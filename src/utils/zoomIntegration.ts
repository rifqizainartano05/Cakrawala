export interface CakrawalaMeetingRoom {
  id: string;
  code: string;
  title: string;
  passcode: string;
  scheduledDate?: string;
  scheduledTime?: string;
  createdAt: string;
}

export interface MeetingChatMessage {
  id: string;
  sender: string;
  text: string;
  timeLabel: string;
}

const SELF_MEET_STORAGE = 'cakrawala_self_meetings_v1';

/** Generates a readable Cakrawala room code (`CKW-XXX-XXX`) without external APIs. */
export function generateSelfMeetingCode(): string {
  const part1 = String(Math.floor(100 + Math.random() * 900));
  const part2 = String(Math.floor(100 + Math.random() * 900));
  return `CKW-${part1}-${part2}`;
}

export function generateSelfPasscode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function createCakrawalaMeetingRoom(
  title = 'Rapat Video Cakrawala',
  customCode?: string,
  customPasscode?: string,
  scheduledDate?: string,
  scheduledTime?: string
): CakrawalaMeetingRoom {
  const normalizedCode = parseSelfMeetingCode(customCode || '') || generateSelfMeetingCode();
  return {
    id: `meet-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    code: normalizedCode,
    title: title.trim() || 'Rapat Video Cakrawala',
    passcode: (customPasscode || '').trim() || generateSelfPasscode(),
    scheduledDate: scheduledDate?.trim() || undefined,
    scheduledTime: scheduledTime?.trim() || undefined,
    createdAt: new Date().toISOString(),
  };
}

export function formatMeetingDateLabel(dateStr?: string): string {
  if (!dateStr) return '';
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return dateStr;
  const [, y, m, d] = match;
  const dt = new Date(Number(y), Number(m) - 1, Number(d));
  if (Number.isNaN(dt.getTime())) return dateStr;
  return dt.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/** Parses room code (`CKW-123-456`, `?meet=CKW-...`, or `123456`) cleanly. */
export function parseSelfMeetingCode(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  try {
    if (/^https?:\/\//i.test(trimmed)) {
      const u = new URL(trimmed);
      const q = u.searchParams.get('meet');
      if (q) return parseSelfMeetingCode(q);
    }
  } catch {
    // ignore URL parse error
  }

  const ckw = trimmed.toUpperCase().match(/CKW[- ]?(\d{3})[- ]?(\d{3})/);
  if (ckw) return `CKW-${ckw[1]}-${ckw[2]}`;

  const digits = trimmed.replace(/\D/g, '');
  if (digits.length >= 6 && digits.length <= 11) {
    return `CKW-${digits.slice(0, 3)}-${digits.slice(3, 6)}`;
  }
  return null;
}

export function buildSelfMeetingShareUrl(code: string, passcode?: string): string {
  if (typeof window === 'undefined') return `?meet=${code}`;
  const base = `${window.location.origin}${window.location.pathname}`;
  const params = new URLSearchParams({ meet: code });
  if (passcode) params.set('pwd', passcode);
  return `${base}?${params.toString()}`;
}

export function formatSelfMeetingInvite(opts: {
  room: CakrawalaMeetingRoom;
  docTitle?: string;
}): string {
  const shareUrl = buildSelfMeetingShareUrl(opts.room.code, opts.room.passcode);
  const dateLabel = formatMeetingDateLabel(opts.room.scheduledDate);
  const scheduleLine =
    dateLabel || opts.room.scheduledTime
      ? `Jadwal: ${[dateLabel, opts.room.scheduledTime ? `${opts.room.scheduledTime} WIB` : ''].filter(Boolean).join(' · ')}`
      : '';
  return [
    `Undangan Video Meeting — ${opts.room.title}`,
    scheduleLine,
    opts.docTitle ? `Dokumen / Slide: ${opts.docTitle}` : '',
    `Kode Ruang: ${opts.room.code}`,
    `Passcode: ${opts.room.passcode}`,
    `Link Langsung: ${shareUrl}`,
  ]
    .filter(Boolean)
    .join('\n');
}

export function loadSavedMeetingRooms(): CakrawalaMeetingRoom[] {
  try {
    const raw = localStorage.getItem(SELF_MEET_STORAGE);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CakrawalaMeetingRoom[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveMeetingRooms(rooms: CakrawalaMeetingRoom[]): void {
  try {
    localStorage.setItem(SELF_MEET_STORAGE, JSON.stringify(rooms.slice(0, 12)));
  } catch {
    // ignore storage errors
  }
}
