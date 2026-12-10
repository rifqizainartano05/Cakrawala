export interface ParsedZoomMeeting {
  meetingId: string;
  formattedId: string;
  passcode: string;
  webJoinUrl: string;
  appJoinUrl: string;
  originalUrl: string;
}

export interface ZoomSavedRoom {
  id: string;
  title: string;
  meetingId: string;
  passcode?: string;
  originalUrl?: string;
  savedAt: string;
}

const ZOOM_ROOMS_STORAGE = 'cakrawala_zoom_rooms_v1';

/** Formats digits cleanly into standard Zoom spacing (`xxx xxxx xxxx`). */
export function formatZoomMeetingId(digits: string): string {
  const clean = digits.replace(/\D/g, '');
  if (clean.length === 10) {
    return `${clean.slice(0, 3)} ${clean.slice(3, 6)} ${clean.slice(6)}`;
  }
  if (clean.length === 11) {
    return `${clean.slice(0, 3)} ${clean.slice(3, 7)} ${clean.slice(7)}`;
  }
  return clean;
}

/**
 * Parses a Zoom meeting link (`zoom.us/j/...`, `us05web.zoom.us/j/...`, `zoommtg://...`)
 * or raw numeric Meeting ID into ready-to-launch Zoom Web & Native App URLs.
 */
export function parseZoomMeetingInput(
  rawInput: string,
  passcodeInput = ''
): ParsedZoomMeeting | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  let meetingDigits = '';
  let extractedPwd = passcodeInput.trim();

  if (/^zoommtg:/i.test(trimmed) || /^https?:\/\//i.test(trimmed)) {
    try {
      const normalized = trimmed.replace(/^zoommtg:/i, 'https:');
      const u = new URL(normalized);
      const pwdParam = u.searchParams.get('pwd');
      if (!extractedPwd && pwdParam) extractedPwd = pwdParam;
      const confno = u.searchParams.get('confno');
      if (confno) {
        meetingDigits = confno.replace(/\D/g, '');
      } else {
        const pathMatch = u.pathname.match(/\/(?:j|wc\/join|s)\/(\d{9,11})/);
        if (pathMatch) meetingDigits = pathMatch[1];
      }
    } catch {
      const fallbackMatch = trimmed.match(/(\d{9,11})/);
      if (fallbackMatch) meetingDigits = fallbackMatch[1];
    }
  } else {
    meetingDigits = trimmed.replace(/\D/g, '');
  }

  if (meetingDigits.length < 9 || meetingDigits.length > 11) {
    return null;
  }

  const pwdQuery = extractedPwd ? `?pwd=${encodeURIComponent(extractedPwd)}` : '';
  const appPwdQuery = extractedPwd ? `&pwd=${encodeURIComponent(extractedPwd)}` : '';

  return {
    meetingId: meetingDigits,
    formattedId: formatZoomMeetingId(meetingDigits),
    passcode: extractedPwd,
    webJoinUrl: `https://zoom.us/wc/join/${meetingDigits}${pwdQuery}`,
    appJoinUrl: `zoommtg://zoom.us/join?confno=${meetingDigits}${appPwdQuery}`,
    originalUrl: /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://zoom.us/j/${meetingDigits}${pwdQuery}`,
  };
}

export function formatZoomInviteText(opts: {
  roomTitle: string;
  docTitle?: string;
  meeting: ParsedZoomMeeting;
}): string {
  const lines = [
    `Undangan Zoom Meeting — ${opts.roomTitle.trim() || opts.docTitle || 'Cakrawala'}`,
    opts.docTitle ? `Materi: ${opts.docTitle}` : '',
    `Link Rapat: ${opts.meeting.originalUrl}`,
    `Meeting ID: ${opts.meeting.formattedId}`,
    opts.meeting.passcode ? `Passcode: ${opts.meeting.passcode}` : '',
  ].filter(Boolean);
  return lines.join('\n');
}

export function loadSavedZoomRooms(): ZoomSavedRoom[] {
  try {
    const raw = localStorage.getItem(ZOOM_ROOMS_STORAGE);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ZoomSavedRoom[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveZoomRooms(rooms: ZoomSavedRoom[]): void {
  try {
    localStorage.setItem(ZOOM_ROOMS_STORAGE, JSON.stringify(rooms.slice(0, 12)));
  } catch {
    // ignore storage errors
  }
}
