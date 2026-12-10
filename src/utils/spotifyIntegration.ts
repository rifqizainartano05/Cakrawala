export type SpotifyResourceType = 'track' | 'playlist' | 'album' | 'episode' | 'show';

export interface SpotifyTrackItem {
  id: string;
  type: SpotifyResourceType;
  spotifyUrl: string;
  embedUrl: string;
  title: string;
  subtitle?: string;
  thumbnailUrl?: string;
  previewUrl?: string;
  source: 'oembed' | 'api' | 'curated';
}

const SPOTIFY_LIBRARY_KEY = 'cakrawala_spotify_library_v1';
const SPOTIFY_TOKEN_KEY = 'cakrawala_spotify_access_token_v1';
const SPOTIFY_CLIENT_ID_KEY = 'cakrawala_spotify_client_id_v1';
const SPOTIFY_VERIFIER_KEY = 'cakrawala_spotify_pkce_verifier_v1';

export const CURATED_SPOTIFY_CHANNELS: SpotifyTrackItem[] = [
  {
    id: '37i9dQZF1DWWQRwui0ExPn',
    type: 'playlist',
    spotifyUrl: 'https://open.spotify.com/playlist/37i9dQZF1DWWQRwui0ExPn',
    embedUrl: 'https://open.spotify.com/embed/playlist/37i9dQZF1DWWQRwui0ExPn?utm_source=generator&theme=0',
    title: 'Lofi Beats',
    subtitle: 'Spotify · Fokus & Presentasi Santai',
    source: 'curated',
  },
  {
    id: '37i9dQZF1DWZeKCadgRdKQ',
    type: 'playlist',
    spotifyUrl: 'https://open.spotify.com/playlist/37i9dQZF1DWZeKCadgRdKQ',
    embedUrl: 'https://open.spotify.com/embed/playlist/37i9dQZF1DWZeKCadgRdKQ?utm_source=generator&theme=0',
    title: 'Deep Focus',
    subtitle: 'Spotify · Menulis Dokumen & Riset',
    source: 'curated',
  },
  {
    id: '37i9dQZF1DX4sWSpwq3LiO',
    type: 'playlist',
    spotifyUrl: 'https://open.spotify.com/playlist/37i9dQZF1DX4sWSpwq3LiO',
    embedUrl: 'https://open.spotify.com/embed/playlist/37i9dQZF1DX4sWSpwq3LiO?utm_source=generator&theme=0',
    title: 'Peaceful Piano',
    subtitle: 'Spotify · Latar Presentasi Elegan',
    source: 'curated',
  },
  {
    id: '37i9dQZF1DX0SM0LYsmbMT',
    type: 'playlist',
    spotifyUrl: 'https://open.spotify.com/playlist/37i9dQZF1DX0SM0LYsmbMT',
    embedUrl: 'https://open.spotify.com/embed/playlist/37i9dQZF1DX0SM0LYsmbMT?utm_source=generator&theme=0',
    title: 'Jazz Vibes',
    subtitle: 'Spotify · Instrumental Hangat',
    source: 'curated',
  },
  {
    id: '37i9dQZF1DWXLeA8Omikj7',
    type: 'playlist',
    spotifyUrl: 'https://open.spotify.com/playlist/37i9dQZF1DWXLeA8Omikj7',
    embedUrl: 'https://open.spotify.com/embed/playlist/37i9dQZF1DWXLeA8Omikj7?utm_source=generator&theme=0',
    title: 'Brain Food',
    subtitle: 'Spotify · Elektronik Fokus Kerja',
    source: 'curated',
  },
];

/** Parses `open.spotify.com/...` URLs (including `/intl-id/...`) and `spotify:type:id` URIs. */
export function parseSpotifyResourceUrl(rawInput: string): {
  type: SpotifyResourceType;
  id: string;
  spotifyUrl: string;
  embedUrl: string;
} | null {
  const cleaned = rawInput.trim();
  if (!cleaned) return null;

  const uriMatch = cleaned.match(/^spotify:(track|playlist|album|episode|show):([A-Za-z0-9]+)$/i);
  if (uriMatch) {
    const type = uriMatch[1].toLowerCase() as SpotifyResourceType;
    const id = uriMatch[2];
    return {
      type,
      id,
      spotifyUrl: `https://open.spotify.com/${type}/${id}`,
      embedUrl: `https://open.spotify.com/embed/${type}/${id}?utm_source=generator&theme=0`,
    };
  }

  const urlMatch = cleaned.match(
    /https?:\/\/open\.spotify\.com\/(?:embed\/)?(?:intl-[a-z-]+\/)?(track|playlist|album|episode|show)\/([A-Za-z0-9]+)/i
  );
  if (urlMatch) {
    const type = urlMatch[1].toLowerCase() as SpotifyResourceType;
    const id = urlMatch[2];
    return {
      type,
      id,
      spotifyUrl: `https://open.spotify.com/${type}/${id}`,
      embedUrl: `https://open.spotify.com/embed/${type}/${id}?utm_source=generator&theme=0`,
    };
  }

  return null;
}

/** Fetches genuine track/playlist title & artwork directly from Spotify's public oEmbed endpoint. */
export async function fetchSpotifyOembedMeta(rawInput: string): Promise<SpotifyTrackItem | null> {
  const parsed = parseSpotifyResourceUrl(rawInput);
  if (!parsed) return null;

  const fallback: SpotifyTrackItem = {
    id: parsed.id,
    type: parsed.type,
    spotifyUrl: parsed.spotifyUrl,
    embedUrl: parsed.embedUrl,
    title: `Spotify ${parsed.type.charAt(0).toUpperCase() + parsed.type.slice(1)} (${parsed.id.slice(0, 8)})`,
    subtitle: 'Spotify Embed Player',
    source: 'oembed',
  };

  try {
    const endpoint = `https://open.spotify.com/oembed?url=${encodeURIComponent(parsed.spotifyUrl)}`;
    const res = await fetch(endpoint);
    if (!res.ok) return fallback;
    const data = await res.json();
    return {
      ...fallback,
      title: typeof data?.title === 'string' && data.title.trim() ? data.title.trim() : fallback.title,
      thumbnailUrl: typeof data?.thumbnail_url === 'string' ? data.thumbnail_url : undefined,
      subtitle: `Spotify · ${parsed.type === 'track' ? 'Lagu' : parsed.type === 'playlist' ? 'Playlist' : parsed.type}`,
    };
  } catch {
    return fallback;
  }
}

export function getStoredSpotifyToken(): string {
  try {
    return localStorage.getItem(SPOTIFY_TOKEN_KEY)?.trim() || '';
  } catch {
    return '';
  }
}

export function setStoredSpotifyToken(token: string): void {
  try {
    const clean = token.trim();
    if (clean) localStorage.setItem(SPOTIFY_TOKEN_KEY, clean);
    else localStorage.removeItem(SPOTIFY_TOKEN_KEY);
  } catch {
    // ignore storage quota errors
  }
}

export function getStoredSpotifyClientId(): string {
  try {
    const local = localStorage.getItem(SPOTIFY_CLIENT_ID_KEY)?.trim();
    if (local) return local;
  } catch {
    // ignore
  }
  const envId = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_SPOTIFY_CLIENT_ID;
  return envId ? envId.trim() : '';
}

export function setStoredSpotifyClientId(clientId: string): void {
  try {
    const clean = clientId.trim();
    if (clean) localStorage.setItem(SPOTIFY_CLIENT_ID_KEY, clean);
    else localStorage.removeItem(SPOTIFY_CLIENT_ID_KEY);
  } catch {
    // ignore
  }
}

function randomCodeVerifier(length = 64): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => chars[b % chars.length]).join('');
}

async function sha256Base64Url(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', data);
  const arr = Array.from(new Uint8Array(digest));
  return btoa(String.fromCharCode(...arr))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

/** Starts Spotify OAuth PKCE authorization flow (browser with Client ID configured). */
export async function startSpotifyPkceLogin(clientId: string): Promise<void> {
  const cleanId = clientId.trim();
  if (!cleanId) return;
  setStoredSpotifyClientId(cleanId);
  const verifier = randomCodeVerifier();
  try {
    sessionStorage.setItem(SPOTIFY_VERIFIER_KEY, verifier);
  } catch {
    // ignore
  }
  const challenge = await sha256Base64Url(verifier);
  const redirectUri = `${window.location.origin}${window.location.pathname}`;
  const params = new URLSearchParams({
    client_id: cleanId,
    response_type: 'code',
    redirect_uri: redirectUri,
    code_challenge_method: 'S256',
    code_challenge: challenge,
    scope: 'user-read-playback-state user-modify-playback-state',
  });
  window.location.assign(`https://accounts.spotify.com/authorize?${params.toString()}`);
}

/** Exchanges Spotify PKCE authorization code when returning from `accounts.spotify.com`. */
export async function tryCompleteSpotifyPkceCallback(): Promise<boolean> {
  try {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    const verifier = sessionStorage.getItem(SPOTIFY_VERIFIER_KEY);
    const clientId = getStoredSpotifyClientId();
    if (!code || !verifier || !clientId) return false;

    const redirectUri = `${window.location.origin}${window.location.pathname}`;
    const body = new URLSearchParams({
      client_id: clientId,
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri,
      code_verifier: verifier,
    });
    const res = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    });
    if (!res.ok) return false;
    const json = await res.json();
    if (typeof json?.access_token === 'string' && json.access_token) {
      setStoredSpotifyToken(json.access_token);
      sessionStorage.removeItem(SPOTIFY_VERIFIER_KEY);
      window.history.replaceState({}, '', redirectUri);
      return true;
    }
  } catch {
    // ignore callback errors
  }
  return false;
}

/** Searches tracks & playlists directly on Spotify Web API (`api.spotify.com/v1/search`). */
export async function searchSpotifyCatalog(
  query: string,
  tokenOverride?: string
): Promise<{ items: SpotifyTrackItem[]; needsAuth: boolean; error?: string }> {
  const token = (tokenOverride ?? getStoredSpotifyToken()).trim();
  if (!token) {
    return { items: [], needsAuth: true };
  }

  try {
    const endpoint = `https://api.spotify.com/v1/search?q=${encodeURIComponent(
      query.trim()
    )}&type=track,playlist&limit=6`;
    const res = await fetch(endpoint, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.status === 401) {
      return { items: [], needsAuth: true, error: 'Token Spotify kedaluwarsa, silakan sambungkan ulang.' };
    }
    if (!res.ok) {
      return { items: [], needsAuth: false, error: `Spotify API (${res.status})` };
    }
    const data = await res.json();
    const out: SpotifyTrackItem[] = [];

    const tracks = Array.isArray(data?.tracks?.items) ? data.tracks.items : [];
    for (const t of tracks) {
      if (!t?.id) continue;
      const artists = Array.isArray(t.artists)
        ? t.artists.map((a: { name?: string }) => a?.name).filter(Boolean).join(', ')
        : '';
      out.push({
        id: String(t.id),
        type: 'track',
        spotifyUrl: t.external_urls?.spotify || `https://open.spotify.com/track/${t.id}`,
        embedUrl: `https://open.spotify.com/embed/track/${t.id}?utm_source=generator&theme=0`,
        title: String(t.name || 'Lagu Spotify'),
        subtitle: artists || 'Spotify Track',
        thumbnailUrl: t.album?.images?.[1]?.url || t.album?.images?.[0]?.url,
        previewUrl: typeof t.preview_url === 'string' ? t.preview_url : undefined,
        source: 'api',
      });
    }

    const playlists = Array.isArray(data?.playlists?.items) ? data.playlists.items : [];
    for (const pl of playlists) {
      if (!pl?.id) continue;
      out.push({
        id: String(pl.id),
        type: 'playlist',
        spotifyUrl: pl.external_urls?.spotify || `https://open.spotify.com/playlist/${pl.id}`,
        embedUrl: `https://open.spotify.com/embed/playlist/${pl.id}?utm_source=generator&theme=0`,
        title: String(pl.name || 'Playlist Spotify'),
        subtitle: pl.owner?.display_name ? `Playlist · ${pl.owner.display_name}` : 'Playlist Spotify',
        thumbnailUrl: pl.images?.[0]?.url,
        source: 'api',
      });
    }

    return { items: out, needsAuth: false };
  } catch {
    return { items: [], needsAuth: false, error: 'Gagal terhubung ke Spotify Web API.' };
  }
}

export function loadSavedSpotifyLibrary(): SpotifyTrackItem[] {
  try {
    const raw = localStorage.getItem(SPOTIFY_LIBRARY_KEY);
    if (!raw) return CURATED_SPOTIFY_CHANNELS;
    const parsed = JSON.parse(raw) as SpotifyTrackItem[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : CURATED_SPOTIFY_CHANNELS;
  } catch {
    return CURATED_SPOTIFY_CHANNELS;
  }
}

export function saveSpotifyLibrary(items: SpotifyTrackItem[]): void {
  try {
    localStorage.setItem(SPOTIFY_LIBRARY_KEY, JSON.stringify(items.slice(0, 24)));
  } catch {
    // ignore storage errors
  }
}
