export type SpotifyResourceType = 'track' | 'playlist' | 'album' | 'episode' | 'show';
export type SpotifyMoodCategory = 'Semua' | 'Fokus' | 'Lofi' | 'Piano' | 'Jazz' | 'Akustik';

export interface SpotifyTrackItem {
  id: string;
  type: SpotifyResourceType;
  spotifyUrl: string;
  embedUrl: string;
  title: string;
  subtitle?: string;
  category?: Exclude<SpotifyMoodCategory, 'Semua'>;
  thumbnailUrl?: string;
  source: 'oembed' | 'curated';
}

const SPOTIFY_LIBRARY_KEY = 'cakrawala_spotify_library_v2';

export const SPOTIFY_MOOD_CATEGORIES: SpotifyMoodCategory[] = [
  'Semua',
  'Fokus',
  'Lofi',
  'Piano',
  'Jazz',
  'Akustik',
];

export const CURATED_SPOTIFY_CHANNELS: SpotifyTrackItem[] = [
  {
    id: '37i9dQZF1DWWQRwui0ExPn',
    type: 'playlist',
    spotifyUrl: 'https://open.spotify.com/playlist/37i9dQZF1DWWQRwui0ExPn',
    embedUrl: 'https://open.spotify.com/embed/playlist/37i9dQZF1DWWQRwui0ExPn?utm_source=generator&theme=0',
    title: 'Lofi Beats',
    subtitle: 'Spotify · Chill Beats & Presentasi',
    category: 'Lofi',
    source: 'curated',
  },
  {
    id: '37i9dQZF1DWZeKCadgRdKQ',
    type: 'playlist',
    spotifyUrl: 'https://open.spotify.com/playlist/37i9dQZF1DWZeKCadgRdKQ',
    embedUrl: 'https://open.spotify.com/embed/playlist/37i9dQZF1DWZeKCadgRdKQ?utm_source=generator&theme=0',
    title: 'Deep Focus',
    subtitle: 'Spotify · Ambient Kerja & Riset',
    category: 'Fokus',
    source: 'curated',
  },
  {
    id: '37i9dQZF1DX4sWSpwq3LiO',
    type: 'playlist',
    spotifyUrl: 'https://open.spotify.com/playlist/37i9dQZF1DX4sWSpwq3LiO',
    embedUrl: 'https://open.spotify.com/embed/playlist/37i9dQZF1DX4sWSpwq3LiO?utm_source=generator&theme=0',
    title: 'Peaceful Piano',
    subtitle: 'Spotify · Piano Tenang & Elegan',
    category: 'Piano',
    source: 'curated',
  },
  {
    id: '37i9dQZF1DX0SM0LYsmbMT',
    type: 'playlist',
    spotifyUrl: 'https://open.spotify.com/playlist/37i9dQZF1DX0SM0LYsmbMT',
    embedUrl: 'https://open.spotify.com/embed/playlist/37i9dQZF1DX0SM0LYsmbMT?utm_source=generator&theme=0',
    title: 'Jazz Vibes',
    subtitle: 'Spotify · Instrumental Hangat',
    category: 'Jazz',
    source: 'curated',
  },
  {
    id: '37i9dQZF1DWXLeA8Omikj7',
    type: 'playlist',
    spotifyUrl: 'https://open.spotify.com/playlist/37i9dQZF1DWXLeA8Omikj7',
    embedUrl: 'https://open.spotify.com/embed/playlist/37i9dQZF1DWXLeA8Omikj7?utm_source=generator&theme=0',
    title: 'Brain Food',
    subtitle: 'Spotify · Fokus Produktivitas',
    category: 'Fokus',
    source: 'curated',
  },
  {
    id: '37i9dQZF1DX4E3UdUs7fUx',
    type: 'playlist',
    spotifyUrl: 'https://open.spotify.com/playlist/37i9dQZF1DX4E3UdUs7fUx',
    embedUrl: 'https://open.spotify.com/embed/playlist/37i9dQZF1DX4E3UdUs7fUx?utm_source=generator&theme=0',
    title: 'Afternoon Acoustic',
    subtitle: 'Spotify · Gitar Akustik Ringan',
    category: 'Akustik',
    source: 'curated',
  },
  {
    id: '37i9dQZF1DX8Uebhn9wzrS',
    type: 'playlist',
    spotifyUrl: 'https://open.spotify.com/playlist/37i9dQZF1DX8Uebhn9wzrS',
    embedUrl: 'https://open.spotify.com/embed/playlist/37i9dQZF1DX8Uebhn9wzrS?utm_source=generator&theme=0',
    title: 'Chill Lofi Study Beats',
    subtitle: 'Spotify · Belajar & Menulis',
    category: 'Lofi',
    source: 'curated',
  },
  {
    id: '37i9dQZF1DXbITWG1ZJKYt',
    type: 'playlist',
    spotifyUrl: 'https://open.spotify.com/playlist/37i9dQZF1DXbITWG1ZJKYt',
    embedUrl: 'https://open.spotify.com/embed/playlist/37i9dQZF1DXbITWG1ZJKYt?utm_source=generator&theme=0',
    title: 'Jazz Classics',
    subtitle: 'Spotify · Jazz Standar & Lounge',
    category: 'Jazz',
    source: 'curated',
  },
  {
    id: '37i9dQZF1DWWEJlAGA9gs0',
    type: 'playlist',
    spotifyUrl: 'https://open.spotify.com/playlist/37i9dQZF1DWWEJlAGA9gs0',
    embedUrl: 'https://open.spotify.com/embed/playlist/37i9dQZF1DWWEJlAGA9gs0?utm_source=generator&theme=0',
    title: 'Classical Essentials',
    subtitle: 'Spotify · Orkestra & Klasik',
    category: 'Piano',
    source: 'curated',
  },
  {
    id: '37i9dQZF1DX2yvmlFDqaVP',
    type: 'playlist',
    spotifyUrl: 'https://open.spotify.com/playlist/37i9dQZF1DX2yvmlFDqaVP',
    embedUrl: 'https://open.spotify.com/embed/playlist/37i9dQZF1DX2yvmlFDqaVP?utm_source=generator&theme=0',
    title: 'Acoustic Favorites',
    subtitle: 'Spotify · Pop Akustik Santai',
    category: 'Akustik',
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

/** Fetches track/playlist title & artwork directly from Spotify's public no-key oEmbed endpoint. */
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
      subtitle: `Spotify · ${
        parsed.type === 'track' ? 'Lagu' : parsed.type === 'playlist' ? 'Playlist' : parsed.type
      }`,
    };
  } catch {
    return fallback;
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
    localStorage.setItem(SPOTIFY_LIBRARY_KEY, JSON.stringify(items.slice(0, 30)));
  } catch {
    // ignore storage errors
  }
}
