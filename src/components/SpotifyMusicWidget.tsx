import React, { useCallback, useEffect, useState } from 'react';
import {
  ChevronDown,
  ExternalLink,
  KeyRound,
  Loader2,
  Maximize2,
  Minimize2,
  Music2,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  CURATED_SPOTIFY_CHANNELS,
  type SpotifyTrackItem,
  fetchSpotifyOembedMeta,
  getStoredSpotifyClientId,
  getStoredSpotifyToken,
  loadSavedSpotifyLibrary,
  parseSpotifyResourceUrl,
  saveSpotifyLibrary,
  searchSpotifyCatalog,
  setStoredSpotifyClientId,
  setStoredSpotifyToken,
  startSpotifyPkceLogin,
  tryCompleteSpotifyPkceCallback,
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
  const [loadingFetch, setLoadingFetch] = useState(false);
  const [searchResults, setSearchResults] = useState<SpotifyTrackItem[] | null>(null);
  const [searchStatusNote, setSearchStatusNote] = useState<string | null>(null);

  const [authPanelOpen, setAuthPanelOpen] = useState(false);
  const [clientIdDraft, setClientIdDraft] = useState(getStoredSpotifyClientId);
  const [tokenDraft, setTokenDraft] = useState(getStoredSpotifyToken);
  const [showList, setShowList] = useState(true);

  // Complete PKCE callback automatically if user returned from Spotify login.
  useEffect(() => {
    void tryCompleteSpotifyPkceCallback().then((ok) => {
      if (ok) {
        setTokenDraft(getStoredSpotifyToken());
        notify('Spotify Web API berhasil terhubung!');
      }
    });
  }, [notify]);

  // Hydrate cover art & real titles from Spotify public oEmbed endpoint when widget opens.
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    const hydrateMissing = async () => {
      const candidates = library.filter((item) => !item.thumbnailUrl).slice(0, 5);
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
      if (!raw) {
        setSearchResults(null);
        setSearchStatusNote(null);
        return;
      }

      setLoadingFetch(true);
      setSearchStatusNote(null);

      try {
        // 1) Direct Spotify URL or URI -> fetch directly from official open.spotify.com/oembed!
        if (parseSpotifyResourceUrl(raw)) {
          const item = await fetchSpotifyOembedMeta(raw);
          if (item) {
            addAndPlayItem(item);
            setQueryOrUrl('');
            setSearchResults(null);
            notify(`Mengambil dari Spotify: ${item.title}`);
          } else {
            setSearchStatusNote('Link Spotify tidak valid. Contoh: https://open.spotify.com/track/...');
          }
          return;
        }

        // 2) Keyword Search -> query api.spotify.com/v1/search when Token is set.
        const apiRes = await searchSpotifyCatalog(raw);
        if (!apiRes.needsAuth && apiRes.items.length > 0) {
          setSearchResults(apiRes.items);
          return;
        }

        const localMatches = library.filter(
          (it) =>
            it.title.toLowerCase().includes(raw.toLowerCase()) ||
            (it.subtitle || '').toLowerCase().includes(raw.toLowerCase())
        );
        setSearchResults(localMatches);
        setSearchStatusNote(
          apiRes.error ||
            'Untuk mencari seluruh katalog Spotify via API, hubungkan Spotify Client ID/Token (ikon kunci) atau tempel langsung link open.spotify.com.'
        );
      } finally {
        setLoadingFetch(false);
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

  if (!isOpen) return null;

  const displayList = searchResults !== null ? searchResults : library;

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
                Diambil dari Spotify · Siap untuk Fokus & Play
              </div>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {!minimized && (
            <button
              type="button"
              data-testid="spotify-auth-toggle"
              onClick={() => setAuthPanelOpen((v) => !v)}
              title="Sambungkan Spotify Client ID / Token Pencarian"
              className={`rounded p-1 transition-colors ${
                authPanelOpen
                  ? 'bg-emerald-500/25 text-emerald-300'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <KeyRound className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            data-testid="spotify-minimize-btn"
            onClick={onToggleMinimize}
            title={minimized ? 'Buka penuh Spotify Mini-Player' : 'Perkecil ke mini-bar'}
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

      {/* Optional Spotify API Auth / PKCE Login Drawer */}
      {!minimized && authPanelOpen && (
        <div className="space-y-2 border-b border-white/10 bg-slate-900/95 px-3 py-2.5 text-xs">
          <div className="flex items-center justify-between text-[10.5px] font-medium text-emerald-300">
            <span className="inline-flex items-center gap-1">
              <Sparkles className="h-3 w-3" /> Spotify Web API Pencarian Lagu
            </span>
            <span className="text-[10px] text-slate-400">Opsional</span>
          </div>
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={clientIdDraft}
              onChange={(e) => {
                setClientIdDraft(e.target.value);
                setStoredSpotifyClientId(e.target.value);
              }}
              placeholder="Spotify App Client ID (PKCE)"
              className="min-w-0 flex-1 rounded border border-white/15 bg-slate-950 px-2 py-1 text-[11px] text-white outline-none focus:border-emerald-400"
            />
            <button
              type="button"
              disabled={!clientIdDraft.trim()}
              onClick={() => void startSpotifyPkceLogin(clientIdDraft)}
              className="shrink-0 rounded bg-emerald-500 px-2 py-1 text-[10.5px] font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-40"
            >
              Login
            </button>
          </div>
          <div className="flex items-center gap-1.5">
            <input
              type="password"
              value={tokenDraft}
              onChange={(e) => setTokenDraft(e.target.value)}
              placeholder="Atau tempel Bearer Token Spotify..."
              className="min-w-0 flex-1 rounded border border-white/15 bg-slate-950 px-2 py-1 text-[11px] text-white outline-none focus:border-emerald-400"
            />
            <button
              type="button"
              onClick={() => {
                setStoredSpotifyToken(tokenDraft);
                setAuthPanelOpen(false);
                notify('Token Spotify disimpan');
              }}
              className="shrink-0 rounded bg-white/15 px-2 py-1 text-[10.5px] font-medium text-white hover:bg-white/25"
            >
              Simpan
            </button>
          </div>
        </div>
      )}

      {/* Paste Spotify URL / Search Bar */}
      {!minimized && (
        <form
          onSubmit={handleSubmitInput}
          className="border-b border-white/10 bg-white/[0.03] px-3 py-2"
        >
          <div className="flex items-center gap-1.5">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                data-testid="spotify-url-input"
                value={queryOrUrl}
                onChange={(e) => setQueryOrUrl(e.target.value)}
                placeholder="Tempel link open.spotify.com atau cari..."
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
          </div>
          {searchStatusNote && (
            <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px] leading-snug text-amber-300/90">
              <span>{searchStatusNote}</span>
              <a
                href={`https://open.spotify.com/search/${encodeURIComponent(queryOrUrl.trim())}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex shrink-0 items-center gap-0.5 font-medium text-emerald-300 underline"
              >
                Spotify Web <ExternalLink className="h-2.5 w-2.5" />
              </a>
            </div>
          )}
        </form>
      )}

      {/* Official Spotify Embed Player (kept mounted even when minimized so playback never drops!) */}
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
              {searchResults !== null
                ? `Hasil Pencarian (${searchResults.length})`
                : `Daftar Putar Spotify (${library.length})`}
            </span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${showList ? 'rotate-180' : ''}`}
            />
          </button>

          {showList && (
            <div
              data-testid="spotify-library-list"
              className="max-h-40 space-y-1 overflow-y-auto px-2 pb-2"
            >
              {displayList.length === 0 ? (
                <div className="py-3 text-center text-[11px] text-slate-500">
                  Tidak ada hasil cocok. Tempel link Spotify di atas untuk memutar lagu apa saja.
                </div>
              ) : (
                displayList.map((item) => {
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
                      {library.length > 1 && item.source !== 'api' && (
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
