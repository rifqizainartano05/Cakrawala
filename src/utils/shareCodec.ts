import LZString from 'lz-string';
import type { DocumentRecord, EditorMode, ShareSettings } from '../types/document';

export interface SharedPayload {
  v: 1;
  mode: EditorMode;
  doc: Pick<
    DocumentRecord,
    | 'id'
    | 'title'
    | 'docKind'
    | 'content'
    | 'spreadsheet'
    | 'presentationMeta'
    | 'pageSetup'
    | 'headerFooter'
    | 'comments'
    | 'tasks'
    | 'share'
    | 'updatedAt'
  >;
}

const MAX_PORTABLE_HASH_LEN = 48000;

export function roleToEditorMode(role: 'viewer' | 'commenter' | 'editor'): EditorMode {
  if (role === 'editor') return 'editing';
  if (role === 'commenter') return 'commenting';
  return 'viewing';
}

export function createShareUrl(
  doc: DocumentRecord,
  overrideShare?: ShareSettings
): { url: string; portable: boolean; length: number } {
  const effectiveShare = overrideShare || doc.share;
  const mode = roleToEditorMode(effectiveShare.linkRole);
  const payload: SharedPayload = {
    v: 1,
    mode,
    doc: {
      id: doc.id,
      title: doc.title,
      docKind: doc.docKind,
      content: doc.content,
      spreadsheet: doc.spreadsheet,
      presentationMeta: doc.presentationMeta,
      pageSetup: doc.pageSetup,
      headerFooter: doc.headerFooter,
      comments: doc.comments,
      tasks: doc.tasks || [],
      share: effectiveShare,
      updatedAt: doc.updatedAt,
    },
  };

  const base = window.location.href.split('#')[0];
  const compressed = LZString.compressToEncodedURIComponent(JSON.stringify(payload));
  if (compressed.length <= MAX_PORTABLE_HASH_LEN) {
    const url = `${base}#share=${compressed}`;
    return { url, portable: true, length: url.length };
  }

  const fallbackUrl = `${base}#doc=${encodeURIComponent(doc.id)}&mode=${mode}`;
  return { url: fallbackUrl, portable: false, length: fallbackUrl.length };
}

export async function copyTextSafely(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export function parseShareFromHash(hash: string):
  | { kind: 'portable'; payload: SharedPayload }
  | { kind: 'local'; docId: string; mode: EditorMode }
  | null {
  if (!hash || hash.length < 2) return null;
  const clean = hash.startsWith('#') ? hash.slice(1) : hash;

  if (clean.startsWith('share=')) {
    try {
      const encoded = clean.slice('share='.length);
      const json = LZString.decompressFromEncodedURIComponent(encoded);
      if (!json) return null;
      const parsed = JSON.parse(json) as SharedPayload;
      if (parsed && parsed.v === 1 && parsed.doc && parsed.doc.content) {
        return { kind: 'portable', payload: parsed };
      }
    } catch {
      return null;
    }
  }

  if (clean.startsWith('doc=')) {
    const params = new URLSearchParams(clean);
    const docId = params.get('doc');
    const modeParam = params.get('mode');
    const mode: EditorMode =
      modeParam === 'editing' || modeParam === 'commenting' || modeParam === 'viewing'
        ? modeParam
        : 'viewing';
    if (docId) {
      return { kind: 'local', docId, mode };
    }
  }

  return null;
}
