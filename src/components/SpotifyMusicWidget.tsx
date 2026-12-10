import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ExternalLink,
  Loader2,
  Maximize2,
  Minimize2,
  Music2,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  CURATED_SPOTIFY_CHANNELS,
  SPOTIFY_MOOD_CATEGORIES,
  type SpotifyMoodCategory,
  type SpotifyTrackItem,
  fetchSpotifyOembedMeta,
  loadSavedSpotifyLibrary,
  parseSpotifyResourceUrl,
  saveSpotifyLibrary,
} from '../utils/spotifyIntegration';

interface SpotifyMusicWidgetProps {
  isOpen: boolean;
  minimized: boolean;
  onToggleMinimize: () => void;
  onClose: () => void;
  notify: (msg: string) => void;
}

const SpotifyBadgeIcon: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M12 2a10 10 0 1 0 10 10A10.011 10.011 0 0 0 12 2Zm4.586 14.424a.623.623 0 0 1-.857.207c-2.348-1.435-5.304-1.76-8.785-.964a.623.623 0 1 1-.277-1.215c3.809-.87 7.076-.496 9.713 1.115a.623.623 0 0 1 .206.857Zm1.224-2.723a.78.78 0 0 1-1.072.257c-2.687-1.652-6.785-2.131-9.965-1.166a.78.78 0 0 1-.452-1.493c3.632-1.102 8.147-.568 11.234 1.328a.78.78 0 0 1 .255 1.074Zm.105-2.835c-3.223-1.914-8.54-2.09-11.618-1.156a.935.935 0 1 1-.543-1.79c3.533-1.072 9.404-.865 13.115 1.338a.935.935 0 0 1-.954 1.608Z" />
  </svg>
);

export const SpotifyMusicWidget: React.FC<SpotifyMusicWidgetProps> = ({
  isOpen,
  minimized,
  onToggleMinimize,
  onClose,
  notify,
}) => {
  const [library, setLibrary] = useState<SpotifyTrackItem[]>(loadSavedSpotifyLibrary);
  const [activeTrack, setActiveTrack] = useState<SpotifyTrackItem>(
    () => loadSavedSpotifyLibrary()[0] || CURATED_SPOTIFY_CHANNELS[0]
  );
  const [queryOrUrl, setQueryOrUrl] = useState('');
  const [activeCategory, setActiveCategory] = useState<SpotifyMoodCategory>('Semua');
  const [loadingFetch, setLoadingFetch] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [showList, setShowList] = useState(true);

  // Hydrate cover art & real titles directly from Spotify's public no-key oEmbed endpoint.
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    const hydrateMissing = async () => {
      const candidates = library.filter((item) => !item.thumbnailUrl).slice(0, 6);
      if (candidates.length === 0) return;
      const updated = [...library];
      let changed = false;
      for (const item of candidates) {
        const meta = await fetchSpotifyOembedMeta(item.spotifyUrl);
        if (cancelled) return;
        if (meta) {
          const idx = updated.findIndex((x) => x.id === item.id && x.type === item.type);
          if (idx !== -1) {
            updated[idx] = {
              ...updated[idx],
              title: meta.title || updated[idx].title,
              thumbnailUrl: meta.thumbnailUrl,
            };
            changed = true;
          }
        }
      }
      if (changed && !cancelled) {
        setLibrary(updated);
        saveSpotifyLibrary(updated);
        setActiveTrack((prev) => updated.find((x) => x.id === prev.id && x.type === prev.type) || prev);
      }
    };
    void hydrateMissing();
    return () => {
      cancelled = true;
    };
  }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  const addAndPlayItem = useCallback((item: SpotifyTrackItem) => {
    setActiveTrack(item);
    setLibrary((prev) => {
      const deduped = prev.filter((x) => !(x.id === item.id && x.type === item.type));
      const next = [item, ...deduped];
      saveSpotifyLibrary(next);
      return next;
    });
  }, []);

  const handleSubmitInput = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      const raw = queryOrUrl.trim();
      setStatusNote(null);
      if (!raw) return;

      if (parseSpotifyResourceUrl(raw)) {
        setLoadingFetch(true);
        try {
          const item = await fetchSpotifyOembedMeta(raw);
          if (item) {
            addAndPlayItem(item);
            setQueryOrUrl('');
            notify(`Mengambil dari Spotify: ${item.title}`);
          } else {
            setStatusNote('Link Spotify belum sesuai. Contoh: https://open.spotify.com/track/...');
          }
        } finally {
          setLoadingFetch(false);
        }
        return;
      }

      // When typing keywords without URL, filter locally immediately and play top match if unique.
      const q = raw.toLowerCase();
      const matches = library.filter(
        (it) =>
          it.title.toLowerCase().includes(q) ||
          (it.subtitle || '').toLowerCase().includes(q) ||
          (it.category || '').toLowerCase().includes(q)
      );
      if (matches.length === 0) {
        setStatusNote('Tidak ada di daftar lokal — cari di Spotify Web lalu tempel link lagunya.');
      } else {
        setShowList(true);
      }
    },
    [queryOrUrl, addAndPlayItem, library, notify]
  );

  const handleRemoveFromLibrary = useCallback(
    (id: string, type: SpotifyTrackItem['type']) => {
      setLibrary((prev) => {
        const next = prev.filter((it) => !(it.id === id && it.type === type));
        const safeNext = next.length > 0 ? next : CURATED_SPOTIFY_CHANNELS;
        saveSpotifyLibrary(safeNext);
        if (activeTrack.id === id && activeTrack.type === type) {
          setActiveTrack(safeNext[0]);
        }
        return safeNext;
      });
    },
    [activeTrack]
  );

  const filteredList = useMemo(() => {
    const q = parseSpotifyResourceUrl(queryOrUrl) ? '' : queryOrUrl.trim().toLowerCase();
    return library.filter((item) => {
      const catOk = activeCategory === 'Semua' || item.category === activeCategory;
      const textOk =
        !q ||
        item.title.toLowerCase().includes(q) ||
        (item.subtitle || '').toLowerCase().includes(q) ||
        (item.category || '').toLowerCase().includes(q);
      return catOk && textOk;
    });
  }, [library, activeCategory, queryOrUrl]);

  if (!isOpen) return null;

  return (
    <div
      data-testid="spotify-mini-player"
      className={`no-print fixed right-4 bottom-8 z-[110] overflow-hidden rounded-xl border border-emerald-500/35 bg-slate-950/95 text-slate-100 shadow-2xl backdrop-blur-md transition-all ${
        minimized ? 'w-[264px]' : 'w-[356px] max-w-[calc(100vw-2rem)]'
      }`}
    >
      {/* Header Bar */}
      <div className="flex items-center justify-between border-b border-white/10 bg-gradient-to-r from-emerald-500/20 via-slate-900 to-slate-900 px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-slate-950">
            <SpotifyBadgeIcon className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0">
            <div className="truncate text-xs font-semibold text-white">
              {minimized ? activeTrack.title : 'Musik Spotify'}
            </div>
            {!minimized && (
              <div className="truncate text-[10px] text-emerald-300/90">
                Langsung dari Spotify · Tanpa API Key
              </div>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            data-testid="spotify-minimize-btn"
            onClick={onToggleMinimize}
            title={minimized ? 'Buka penuh Spotify Player' : 'Perkecil ke mini-bar'}
            className="rounded p-1 text-slate-300 hover:bg-white/10 hover:text-white"
          >
            {minimized ? <Maximize2 className="h-3.5 w-3.5" /> : <Minimize2 className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            data-testid="spotify-close-btn"
            onClick={onClose}
            title="Tutup Spotify Player"
            className="rounded p-1 text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Paste Spotify URL / Filter Bar + Mood Chips */}
      {!minimized && (
        <div className="space-y-2 border-b border-white/10 bg-white/[0.03] px-3 py-2">
          <form onSubmit={handleSubmitInput} className="flex items-center gap-1.5">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                data-testid="spotify-url-input"
                value={queryOrUrl}
                onChange={(e) => {
                  setQueryOrUrl(e.target.value);
                  setStatusNote(null);
                }}
                placeholder="Tempel link Spotify atau filter..."
                className="w-full rounded-md border border-white/15 bg-slate-900 py-1 pr-2 pl-6 text-[11px] text-white placeholder:text-slate-500 outline-none focus:border-emerald-400"
              />
            </div>
            <button
              type="submit"
              disabled={loadingFetch}
              data-testid="spotify-fetch-btn"
              className="inline-flex h-[26px] shrink-0 items-center gap-1 rounded-md bg-emerald-500 px-2.5 text-[11px] font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
            >
              {loadingFetch ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Ambil'}
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-1">
            {SPOTIFY_MOOD_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`rounded-full px-2 py-0.5 text-[10px] font-medium transition-colors ${
                  activeCategory === cat
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-white/10 text-slate-300 hover:bg-white/15'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {statusNote && (
            <div className="flex items-center justify-between gap-2 text-[10px] leading-snug text-amber-300/90">
              <span>{statusNote}</span>
              <a
                href={`https://open.spotify.com/search/${encodeURIComponent(queryOrUrl.trim())}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex shrink-0 items-center gap-0.5 font-medium text-emerald-300 underline"
              >
                Cari di Spotify <ExternalLink className="h-2.5 w-2.5" />
              </a>
            </div>
          )}
        </div>
      )}

      {/* Official Spotify Embed Player (kept mounted when minimized so playback never drops) */}
      <div
        className={
          minimized
            ? 'pointer-events-none h-0 w-0 overflow-hidden opacity-0'
            : 'border-b border-white/10 bg-black/40 p-2'
        }
      >
        <iframe
          key={`${activeTrack.type}-${activeTrack.id}`}
          data-testid="spotify-embed-iframe"
          title={`Spotify Player — ${activeTrack.title}`}
          src={activeTrack.embedUrl}
          width="100%"
          height="152"
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          loading="lazy"
          className="rounded-lg border-0 bg-slate-900"
        />
        <div className="mt-1.5 flex items-center justify-between px-1 text-[10px] text-slate-400">
          <span className="truncate font-medium text-slate-200">{activeTrack.title}</span>
          <a
            href={activeTrack.spotifyUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex shrink-0 items-center gap-1 text-emerald-300 hover:underline"
          >
            Buka Spotify <ExternalLink className="h-2.5 w-2.5" />
          </a>
        </div>
      </div>

      {/* Collapsible Playlist & Track Picker */}
      {!minimized && (
        <div className="bg-slate-950/60">
          <button
            type="button"
            onClick={() => setShowList((v) => !v)}
            className="flex w-full items-center justify-between px-3 py-1.5 text-[10.5px] font-medium text-slate-300 hover:bg-white/5"
          >
            <span className="inline-flex items-center gap-1.5">
              <Music2 className="h-3 w-3 text-emerald-400" />
              Playlist & Lagu Spotify ({filteredList.length})
            </span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${showList ? 'rotate-180' : ''}`}
            />
          </button>

          {showList && (
            <div
              data-testid="spotify-library-list"
              className="max-h-36 space-y-1 overflow-y-auto px-2 pb-2"
            >
              {filteredList.length === 0 ? (
                <div className="py-3 text-center text-[11px] text-slate-500">
                  Tidak ada yang cocok — tempel link lagu Spotify di kolom atas lalu klik Ambil.
                </div>
              ) : (
                filteredList.map((item) => {
                  const isActive = item.id === activeTrack.id && item.type === activeTrack.type;
                  return (
                    <div
                      key={`${item.type}-${item.id}`}
                      data-testid={`spotify-item-${item.id}`}
                      className={`group flex items-center gap-2 rounded-lg border px-2 py-1.5 transition-colors ${
                        isActive
                          ? 'border-emerald-400/50 bg-emerald-500/15'
                          : 'border-white/5 bg-white/[0.02] hover:border-white/15 hover:bg-white/[0.06]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => addAndPlayItem(item)}
                        className="flex min-w-0 flex-1 items-center gap-2 text-left"
                      >
                        {item.thumbnailUrl ? (
                          <img
                            src={item.thumbnailUrl}
                            alt={item.title}
                            className="h-8 w-8 shrink-0 rounded object-cover"
                          />
                        ) : (
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-emerald-500/20 text-emerald-300">
                            <SpotifyBadgeIcon className="h-4 w-4" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-[11.5px] font-medium text-white">
                            {item.title}
                          </div>
                          <div className="truncate text-[10px] text-slate-400">
                            {item.subtitle || 'Spotify'}
                          </div>
                        </div>
                      </button>
                      {library.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveFromLibrary(item.id, item.type)}
                          title="Hapus dari daftar"
                          className="rounded p-1 text-slate-500 opacity-0 transition group-hover:opacity-100 hover:bg-rose-500/20 hover:text-rose-300"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
