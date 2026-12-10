import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import type { JSONContent } from '@tiptap/core';
import { AlignCenter, AlignLeft, AlignRight, ChevronDown, ExternalLink, Link2Off, Lock, Pencil } from 'lucide-react';

import { createEditorExtensions } from './editor/createExtensions';

import { IdeTitleBar, type HeaderActionHandlers } from './components/IdeTitleBar';
import { ActivityBar, type ActivityView } from './components/ActivityBar';
import { PrimarySidebar, WELCOME_TAB_ID } from './components/PrimarySidebar';
import { EditorTabBar } from './components/EditorTabBar';
import { FormattingToolbar, type CopiedFormat } from './components/FormattingToolbar';
import { SpreadsheetToolbar, type BorderPresetMode } from './components/SpreadsheetToolbar';
import { SpreadsheetCanvas, type SheetSelection } from './components/SpreadsheetCanvas';
import {
  PresentationToolbar,
  extractSlideDocJson,
  joinSlidesToJson,
  replaceSlideAtIndex,
  splitSlidesFromJson,
  stripPageBreaksFromNodes,
} from './components/PresentationToolbar';
import { PresentationSlideshowModal } from './components/PresentationSlideshowModal';
import { NewBlankChooserModal } from './components/NewBlankChooserModal';
import { SpotifyMusicWidget } from './components/SpotifyMusicWidget';
import { ZoomMeetingModal } from './components/ZoomMeetingModal';
import { SlideDecorLayer, isDarkHexColor } from './components/SlidePreviewRenderer';
import {
  SlideInteractiveOverlay,
  buildInsertedSlideNodeJson,
  type SlideDraggableElementKind,
} from './components/SlideInteractiveOverlay';
import { EditorRuler } from './components/EditorRuler';
import { InspectorSidebar, type RightInspectorTab } from './components/InspectorSidebar';
import { BottomPanel } from './components/BottomPanel';
import { WelcomeTabView } from './components/WelcomeTabView';
import { StatusBar } from './components/StatusBar';
import { FindReplaceBar } from './components/FindReplaceBar';
import { SelectionBubbleMenu } from './components/SelectionBubbleMenu';
import { ShareModal } from './components/ShareModal';
import { PageSetupModal } from './components/PageSetupModal';
import { HeaderFooterModal } from './components/HeaderFooterModal';
import { CommandPalette, type CommandItem } from './components/CommandPalette';
import {
  InsertImageDialog,
  InsertLinkDialog,
  InsertTableDialog,
  ShortcutsDialog,
  SpecialCharsDialog,
  TemplatesDialog,
  WordCountDialog,
} from './components/DocumentDialogs';
import { TemplateAiModal } from './components/TemplateAiModal';
import { KopSuratSignatureModal, type TemplateBuilderMode } from './components/KopSuratSignatureModal';
import { ScanDocumentModal } from './components/ScanDocumentModal';
import { ProfileDialog, SettingsDialog } from './components/WorkbenchDialogs';

import {
  DEFAULT_HEADER_FOOTER,
  DEFAULT_PAGE_SETUP,
  PAGE_NUMBER_FORMAT_OPTIONS,
  applyCapsLockToFormat,
  applyCapsLockToListType,
  resolveOrientedDimensions,
  resolvePageNumberLabel,
  resolveUnifiedBand,
} from './constants/editor';
import { BLANK_DOCUMENT_TEMPLATE } from './data/templates';
import type { SlideDesignTemplate } from './data/slideTemplates';
import type {
  DocumentComment,
  DocumentKind,
  DocumentRecord,
  DocumentTask,
  DocumentTemplate,
  DocumentVersion,
  EditorMode,
  HeaderFooterAlignment,
  HeaderFooterConfig,
  PageNumberFormat,
  PageSetup,
  PresentationMeta,
  ShareSettings,
  SlideDecorTheme,
  SlideSubtitleCue,
  SlideTransitionEffect,
  SpreadsheetCellStyle,
  SpreadsheetData,
  UserProfile,
} from './types/document';
import {
  appendEditHistory,
  computeDocumentStats,
  createDocumentFromTemplate,
  createVersionSnapshot,
  duplicateDocumentRecord,
  extractOutlineFromEditor,
  generateId,
  getLocalAuthorName,
  getLocalUserProfile,
  loadActiveDocId,
  loadDocuments,
  saveActiveDocId,
  saveDocuments,
  setLocalUserProfile,
  summarizeContentChange,
} from './utils/storage';
import {
  exportAsCsv,
  exportAsHtml,
  exportAsJson,
  exportAsMarkdown,
  exportAsPlainText,
  copyRichToClipboard,
} from './utils/exportFormats';
import { createStarterFormatTemplate } from './utils/exportPptx';
import {
  cellKey,
  colIndexToLetters,
  ensureSpreadsheetData,
  evaluateCellDisplay,
  formatA1Ref,
  spreadsheetToJsonTable,
} from './utils/spreadsheetEngine';
import {
  createShareUrl,
  parseShareFromHash,
  type SharedPayload,
} from './utils/shareCodec';

function buildSharedDocumentRecord(p: SharedPayload['doc']): DocumentRecord {
  return {
    id: p.id,
    title: p.title,
    docKind: p.docKind,
    content: p.content,
    spreadsheet: p.spreadsheet,
    presentationMeta: p.presentationMeta,
    starred: false,
    trashed: false,
    createdAt: p.updatedAt,
    updatedAt: p.updatedAt,
    pageSetup: p.pageSetup || structuredClone(DEFAULT_PAGE_SETUP),
    headerFooter: p.headerFooter || structuredClone(DEFAULT_HEADER_FOOTER),
    comments: p.comments || [],
    tasks: p.tasks || [],
    versions: [],
    share: p.share,
  };
}

const TAB_ID = generateId('tab');
const IDE_THEME_KEY = 'cakrawala_ide_theme_v1';
const DARK_PAPER_KEY = 'cakrawala_dark_paper_v1';
const OPEN_TABS_KEY = 'cakrawala_open_tabs_v1';

function loadSavedIdeTheme(): 'dark' | 'light' {
  try {
    return localStorage.getItem(IDE_THEME_KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

function loadSavedDarkPaper(): boolean {
  try {
    return localStorage.getItem(DARK_PAPER_KEY) === 'true';
  } catch {
    return false;
  }
}

function loadInitialTabs(docs: DocumentRecord[], activeId: string, isShared: boolean): string[] {
  if (isShared) return [activeId];
  try {
    const raw = localStorage.getItem(OPEN_TABS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const validIds = parsed.filter(
          (id): id is string =>
            typeof id === 'string' &&
            (id === WELCOME_TAB_ID || docs.some((d) => d.id === id && !d.trashed))
        );
        if (!validIds.includes(activeId) && docs.some((d) => d.id === activeId && !d.trashed)) {
          validIds.push(activeId);
        }
        if (validIds.length > 0) return validIds;
      }
    }
  } catch {
    // ignore storage errors
  }
  return [WELCOME_TAB_ID, activeId];
}

export function App() {
  const initialHashShare = useMemo(() => parseShareFromHash(window.location.hash), []);

  const [documents, setDocuments] = useState<DocumentRecord[]>(() => loadDocuments());
  const [activeDocId, setActiveDocId] = useState<string>(() => {
    const loaded = loadDocuments();
    if (initialHashShare?.kind === 'local') {
      const exists = loaded.find((d) => d.id === initialHashShare.docId && !d.trashed);
      if (exists) return exists.id;
    }
    return loadActiveDocId(loaded);
  });

  const [openTabIds, setOpenTabIds] = useState<string[]>(() => {
    const loaded = loadDocuments();
    const initialDocId =
      initialHashShare?.kind === 'local'
        ? loaded.find((d) => d.id === initialHashShare.docId && !d.trashed)?.id || loadActiveDocId(loaded)
        : loadActiveDocId(loaded);
    return loadInitialTabs(loaded, initialDocId, Boolean(initialHashShare));
  });
  const [activeTabId, setActiveTabId] = useState<string>(() => {
    if (initialHashShare?.kind === 'portable') return initialHashShare.payload.doc.id;
    if (initialHashShare?.kind === 'local') return initialHashShare.docId;
    return activeDocId;
  });

  // Tab navigation history (VS Code Back / Forward)
  const [tabHistory, setTabHistory] = useState<string[]>(() => [activeTabId]);
  const [tabHistoryCursor, setTabHistoryCursor] = useState<number>(0);

  const [restrictedAccess, setRestrictedAccess] = useState<boolean>(() => {
    if (initialHashShare?.kind === 'portable') {
      return initialHashShare.payload.doc.share?.generalAccess === 'restricted';
    }
    if (initialHashShare?.kind === 'local') {
      const loaded = loadDocuments();
      const target = loaded.find((d) => d.id === initialHashShare.docId && !d.trashed);
      return !target || target.share?.generalAccess === 'restricted';
    }
    return false;
  });

  const [sharedDoc, setSharedDoc] = useState<DocumentRecord | null>(() => {
    if (initialHashShare?.kind === 'portable') {
      return buildSharedDocumentRecord(initialHashShare.payload.doc);
    }
    return null;
  });

  const [sharedAccessLock, setSharedAccessLock] = useState<'viewing' | 'commenting' | null>(() => {
    if (initialHashShare?.kind === 'portable') {
      const m = initialHashShare.payload.mode;
      return m === 'viewing' || m === 'commenting' ? m : null;
    }
    if (initialHashShare?.kind === 'local') {
      const m = initialHashShare.mode;
      return m === 'viewing' || m === 'commenting' ? m : null;
    }
    return null;
  });

  const [mode, setMode] = useState<EditorMode>(() => {
    if (initialHashShare?.kind === 'portable') return initialHashShare.payload.mode;
    if (initialHashShare?.kind === 'local') return initialHashShare.mode;
    return 'editing';
  });

  const fallbackEmptyDoc = useMemo(
    () => createDocumentFromTemplate(BLANK_DOCUMENT_TEMPLATE),
    []
  );

  const activeDoc = useMemo(() => {
    if (sharedDoc) return sharedDoc;
    return documents.find((d) => d.id === activeDocId) || documents[0] || fallbackEmptyDoc;
  }, [sharedDoc, documents, activeDocId, fallbackEmptyDoc]);

  const isWelcomeActive = !sharedDoc && activeTabId === WELCOME_TAB_ID;

  const openedWordTargetDoc = useMemo(() => {
    if (sharedDoc) {
      return sharedDoc.docKind !== 'spreadsheet' && sharedDoc.docKind !== 'presentation'
        ? sharedDoc
        : null;
    }
    const isWordLike = (d: DocumentRecord | undefined): d is DocumentRecord =>
      Boolean(d && !d.trashed && d.docKind !== 'spreadsheet' && d.docKind !== 'presentation');

    if (!isWelcomeActive && isWordLike(activeDoc)) return activeDoc;

    const byActiveId = documents.find((d) => d.id === activeDocId);
    if (openTabIds.includes(activeDocId) && isWordLike(byActiveId)) return byActiveId;

    for (let i = openTabIds.length - 1; i >= 0; i -= 1) {
      const tid = openTabIds[i];
      if (tid === WELCOME_TAB_ID) continue;
      const found = documents.find((d) => d.id === tid);
      if (isWordLike(found)) return found;
    }

    if (isWordLike(activeDoc)) return activeDoc;
    return documents.find((d) => isWordLike(d)) || null;
  }, [sharedDoc, isWelcomeActive, activeDoc, documents, activeDocId, openTabIds]);

  // Workbench Layout & Theme States
  const [ideTheme, setIdeTheme] = useState<'dark' | 'light'>(loadSavedIdeTheme);
  const [darkPaper, setDarkPaper] = useState<boolean>(loadSavedDarkPaper);
  const [editorTick, setEditorTick] = useState(0);
  const [saveState, setSaveState] = useState<'saved' | 'saving'>('saved');
  const [zoom, setZoom] = useState(100);
  const [showRuler, setShowRuler] = useState(true);
  const [spellcheck, setSpellcheck] = useState(true);
  const [focusMode, setFocusMode] = useState(false);
  const [slideActiveTool, setSlideActiveTool] = useState<'select' | 'text'>('select');

  const [leftSidebarOpen, setLeftSidebarOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 900 : true
  );
  const [leftSidebarView, setLeftSidebarView] = useState<ActivityView>('explorer');
  const [leftSidebarWidth, setLeftSidebarWidth] = useState<number>(256);

  const [rightPanel, setRightPanel] = useState<RightInspectorTab | null>(null);
  const [rightSidebarWidth, setRightSidebarWidth] = useState<number>(300);

  const [bottomPanelOpen, setBottomPanelOpen] = useState<boolean>(false);
  const [bottomPanelHeight, setBottomPanelHeight] = useState<number>(210);

  const [draggingSash, setDraggingSash] = useState<'left' | 'right' | 'bottom' | null>(null);

  // Dialog & Popover States
  const [findOpen, setFindOpen] = useState(false);
  const [findWithReplace, setFindWithReplace] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [commandPalettePrefix, setCommandPalettePrefix] = useState<'' | '>' | '@'>('');
  const [shareOpen, setShareOpen] = useState(false);
  const [pageSetupOpen, setPageSetupOpen] = useState(false);
  const [headerFooterOpen, setHeaderFooterOpen] = useState(false);
  const [wordCountOpen, setWordCountOpen] = useState(false);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [pendingAiTemplate, setPendingAiTemplate] = useState<DocumentTemplate | null>(null);
  const [pendingAiReplaceCurrent, setPendingAiReplaceCurrent] = useState(false);
  const [builderModalMode, setBuilderModalMode] = useState<TemplateBuilderMode>(null);
  const [scanModalOpen, setScanModalOpen] = useState(false);
  const [spotifyOpen, setSpotifyOpen] = useState(false);
  const [spotifyMinimized, setSpotifyMinimized] = useState(false);
  const [zoomModalOpen, setZoomModalOpen] = useState(false);
  const [zoomMinimized, setZoomMinimized] = useState(false);
  const [zoomPipEnabled, setZoomPipEnabled] = useState(false);
  const [zoomInitialCode, setZoomInitialCode] = useState<string | null>(null);

  useEffect(() => {
    document.title = 'Cakrawala';
    try {
      const meetCode = new URLSearchParams(window.location.search).get('meet');
      if (meetCode && meetCode.trim()) {
        setZoomInitialCode(meetCode.trim());
        setZoomMinimized(false);
        setZoomModalOpen(true);
      }
    } catch {
      // ignore URL search read errors
    }
  }, []);

  useEffect(() => {
    if ((isWelcomeActive || activeDoc.docKind !== 'presentation') && bottomPanelOpen) {
      setBottomPanelOpen(false);
    }
  }, [isWelcomeActive, activeDoc.docKind, bottomPanelOpen]);
  const [tableDialogOpen, setTableDialogOpen] = useState(false);
  const [imageDialogOpen, setImageDialogOpen] = useState(false);
  const [linkDialogOpen, setLinkDialogOpen] = useState(false);
  const [specialCharsOpen, setSpecialCharsOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile>(getLocalUserProfile);
  const [profileOpen, setProfileOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [activeBandEdit, setActiveBandEdit] = useState<{
    pos: 'header' | 'footer';
    pageNum: number;
  } | null>(null);
  const [bandOptionsOpen, setBandOptionsOpen] = useState(false);
  const [bandNumMenu, setBandNumMenu] = useState<{
    source: 'number' | 'strip';
    pos: 'header' | 'footer';
    pageNum: number;
  } | null>(null);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [copiedSheetStyle, setCopiedSheetStyle] = useState<SpreadsheetCellStyle | null>(null);
  const [sheetSelection, setSheetSelection] = useState<SheetSelection>({
    anchorRow: 0,
    anchorCol: 0,
    focusRow: 0,
    focusCol: 0,
  });
  const [slideshowOpen, setSlideshowOpen] = useState(false);
  const [newBlankChooserOpen, setNewBlankChooserOpen] = useState(false);

  // Comments & Format Painter
  const [pendingCommentRange, setPendingCommentRange] = useState<{
    from: number;
    to: number;
    quote: string;
  } | null>(null);
  const [activeCommentId, setActiveCommentId] = useState<string | null>(null);
  const [copiedFormat, setCopiedFormat] = useState<CopiedFormat | null>(null);

  // Active Link Floating Pill
  const [linkFloating, setLinkFloating] = useState<{
    href: string;
    top: number;
    left: number;
  } | null>(null);

  // Toast & Page Estimation
  const [toast, setToast] = useState<string | null>(null);
  const [measuredPageCount, setMeasuredPageCount] = useState(1);
  const [historyTick, setHistoryTick] = useState(0);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const paperRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [deskSize, setDeskSize] = useState<{ width: number; height: number }>({
    width: 920,
    height: 560,
  });
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const activeSlideIndexRef = useRef(0);
  activeSlideIndexRef.current = activeSlideIndex;
  const handleAddSlideRef = useRef<() => void>(() => {});
  const saveTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const lastAutoVersionAtRef = useRef<number>(Date.now());
  const broadcastRef = useRef<BroadcastChannel | null>(null);
  const activeDocIdRef = useRef(activeDoc.id);
  activeDocIdRef.current = activeDoc.id;
  const activeDocRef = useRef(activeDoc);
  activeDocRef.current = activeDoc;
  const documentsRef = useRef(documents);
  documentsRef.current = documents;
  const bandFocusKeyRef = useRef<string | null>(null);
  const [bandMeasuredPx, setBandMeasuredPx] = useState<{ header: number; footer: number }>({
    header: 0,
    footer: 0,
  });

  const resolveDocContentForEditor = useCallback((doc: DocumentRecord, slideIdx = 0): JSONContent => {
    return doc.docKind === 'presentation' ? extractSlideDocJson(doc.content, slideIdx) : doc.content;
  }, []);

  const composeFullDocJson = useCallback(
    (doc: DocumentRecord, editorJson: JSONContent, slideIdx = activeSlideIndexRef.current): JSONContent => {
      if (doc.docKind !== 'presentation') return editorJson;
      return replaceSlideAtIndex(doc.content, slideIdx, stripPageBreaksFromNodes(editorJson.content));
    },
    []
  );

  useLayoutEffect(() => {
    activeSlideIndexRef.current = 0;
    setActiveSlideIndex(0);
  }, [activeDoc.id]);

  useLayoutEffect(() => {
    const el = scrollContainerRef.current;
    if (!el || isWelcomeActive) return;
    const syncSize = () => {
      const nextW = el.clientWidth;
      const nextH = el.clientHeight;
      if (nextW > 0 && nextH > 0) {
        setDeskSize((prev) =>
          prev.width === nextW && prev.height === nextH ? prev : { width: nextW, height: nextH }
        );
      }
    };
    syncSize();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(syncSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, [isWelcomeActive, activeDoc.id, leftSidebarOpen, rightPanel, bottomPanelOpen, focusMode]);

  useEffect(() => {
    if (!activeBandEdit) bandFocusKeyRef.current = null;
  }, [activeBandEdit]);

  useEffect(() => {
    setBandMeasuredPx({ header: 0, footer: 0 });
  }, [activeDoc.id]);

  type TimelineUndoEntry =
    | { kind: 'editor' }
    | { kind: 'pageSetup'; before: PageSetup; after: PageSetup };
  const undoStackRef = useRef<TimelineUndoEntry[]>([]);
  const redoStackRef = useRef<TimelineUndoEntry[]>([]);
  const suppressHistoryTrackingRef = useRef(false);

  // Persist theme, paper mode, and open tabs
  useEffect(() => {
    document.documentElement.dataset.ideTheme = ideTheme;
    try {
      localStorage.setItem(IDE_THEME_KEY, ideTheme);
    } catch {
      // ignore
    }
  }, [ideTheme]);

  useEffect(() => {
    try {
      localStorage.setItem(DARK_PAPER_KEY, String(darkPaper));
    } catch {
      // ignore
    }
  }, [darkPaper]);

  useEffect(() => {
    if (sharedDoc) return;
    try {
      localStorage.setItem(OPEN_TABS_KEY, JSON.stringify(openTabIds));
    } catch {
      // ignore
    }
  }, [openTabIds, sharedDoc]);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  const recordTabVisit = useCallback(
    (tabId: string) => {
      setTabHistory((prev) => {
        const sliced = prev.slice(0, tabHistoryCursor + 1);
        if (sliced[sliced.length - 1] === tabId) return sliced;
        const next = [...sliced, tabId].slice(-30);
        setTabHistoryCursor(next.length - 1);
        return next;
      });
    },
    [tabHistoryCursor]
  );

  const activateTab = useCallback(
    (tabId: string, pushHistory = true) => {
      if (tabId === WELCOME_TAB_ID) {
        setOpenTabIds((prev) => (prev.includes(WELCOME_TAB_ID) ? prev : [WELCOME_TAB_ID, ...prev]));
        setActiveTabId(WELCOME_TAB_ID);
        if (pushHistory) recordTabVisit(WELCOME_TAB_ID);
        return;
      }

      setOpenTabIds((prev) => (prev.includes(tabId) ? prev : [...prev, tabId]));
      setActiveDocId(tabId);
      setActiveTabId(tabId);
      const targetDoc = documentsRef.current.find((d) => d.id === tabId);
      if (targetDoc?.docKind === 'presentation') {
        setLeftSidebarView('explorer');
      }
      if (pushHistory) recordTabVisit(tabId);
    },
    [recordTabVisit]
  );

  const updateActiveDoc = useCallback(
    (updater: (prev: DocumentRecord) => DocumentRecord, broadcast = true) => {
      const editorName = getLocalUserProfile().name;
      const applyUpdate = (prev: DocumentRecord) => ({
        ...updater(prev),
        lastEditedBy: editorName,
        updatedAt: new Date().toISOString(),
      });

      if (sharedDoc) {
        setSharedDoc((prev) => (prev ? applyUpdate(prev) : prev));
        return;
      }

      setDocuments((prevDocs) => {
        const nextDocs = prevDocs.map((d) => {
          if (d.id !== activeDocIdRef.current) return d;
          const updated = applyUpdate(d);
          activeDocRef.current = updated;
          return updated;
        });
        saveDocuments(nextDocs);
        if (broadcast && broadcastRef.current) {
          const updated = nextDocs.find((d) => d.id === activeDocIdRef.current);
          if (updated) {
            broadcastRef.current.postMessage({
              sender: TAB_ID,
              type: 'doc-updated',
              doc: updated,
            });
          }
        }
        return nextDocs;
      });
    },
    [sharedDoc]
  );

  const appendEditVersionIfChanged = useCallback(
    (doc: DocumentRecord, liveJson: JSONContent, label = 'Edited document'): DocumentVersion[] => {
      const latestVer = doc.versions[0];
      const liveStr = JSON.stringify(liveJson);
      const latestStr = latestVer ? JSON.stringify(latestVer.content) : '';
      if (liveStr === latestStr) return doc.versions;
      const prevWords = latestVer ? latestVer.wordCount : computeDocumentStats(doc.content).words;
      const nextWords = computeDocumentStats(liveJson).words;
      const summary = summarizeContentChange(prevWords, nextWords);
      const snap = createVersionSnapshot({ ...doc, content: liveJson }, label, summary);
      lastAutoVersionAtRef.current = Date.now();
      return [snap, ...doc.versions].slice(0, 50);
    },
    []
  );

  // TipTap Editor Instance
  const editor = useEditor({
    extensions: createEditorExtensions(true, (count) => setMeasuredPageCount(count)),
    content: resolveDocContentForEditor(activeDoc, 0),
    editable: mode === 'editing',
    editorProps: {
      attributes: {
        spellcheck: String(spellcheck),
      },
      handleClick: (_view, _pos, event) => {
        const target = event.target instanceof Element ? event.target : null;
        const commentSpan = target?.closest('[data-comment-id]') as HTMLElement | null;
        if (commentSpan) {
          const cid = commentSpan.getAttribute('data-comment-id');
          if (cid) {
            setActiveCommentId(cid);
            setRightPanel('comments');
          }
        }
        return false;
      },
    },
    onTransaction: ({ transaction }) => {
      if (
        !suppressHistoryTrackingRef.current &&
        transaction.docChanged &&
        transaction.getMeta('addToHistory') !== false &&
        !transaction.getMeta('history$')
      ) {
        undoStackRef.current.push({ kind: 'editor' });
        if (undoStackRef.current.length > 100) undoStackRef.current.shift();
        redoStackRef.current = [];
        setHistoryTick((t) => t + 1);
      }
    },
    onUpdate: ({ editor: ed }) => {
      setSaveState('saving');
      setEditorTick((t) => t + 1);
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      const rawJson = ed.getJSON();
      const slideIdxSnapshot = activeSlideIndexRef.current;
      saveTimerRef.current = window.setTimeout(() => {
        const nowMs = Date.now();
        updateActiveDoc((d) => {
          const fullJson = composeFullDocJson(d, rawJson, slideIdxSnapshot);
          const latestVer = d.versions[0];
          const prevDocWords = computeDocumentStats(d.content).words;
          const prevVerWords = latestVer ? latestVer.wordCount : prevDocWords;
          const nextWords = computeDocumentStats(fullJson).words;
          const editSummary = summarizeContentChange(prevDocWords, nextWords);
          const elapsed = nowMs - lastAutoVersionAtRef.current;
          const shouldCheckpoint =
            (elapsed >= 12000 && JSON.stringify(fullJson) !== JSON.stringify(latestVer?.content || {})) ||
            Math.abs(nextWords - prevVerWords) >= 8;
          return {
            ...d,
            content: fullJson,
            editHistory: appendEditHistory(d, editSummary),
            versions: shouldCheckpoint
              ? appendEditVersionIfChanged(d, fullJson, 'Auto-saved edit')
              : d.versions,
          };
        });
        setSaveState('saved');
      }, 280);
    },
    onSelectionUpdate: ({ editor: ed }) => {
      setEditorTick((t) => t + 1);

      if (ed.isActive('link')) {
        const href = ed.getAttributes('link').href as string | undefined;
        if (href) {
          try {
            const { from } = ed.state.selection;
            const coords = ed.view.coordsAtPos(from);
            setLinkFloating({
              href,
              top: coords.bottom + 8,
              left: Math.min(window.innerWidth - 300, Math.max(16, coords.left)),
            });
            return;
          } catch {
            // ignore
          }
        }
      }
      setLinkFloating(null);
    },
  });

  // Strict Read-only / Editable Sync
  useEffect(() => {
    if (!editor) return;
    editor.setEditable(mode === 'editing');
    if (mode !== 'editing') {
      setCopiedFormat(null);
      setLinkDialogOpen(false);
      setImageDialogOpen(false);
      setPageSetupOpen(false);
      setHeaderFooterOpen(false);
    }
  }, [editor, mode]);

  useEffect(() => {
    if (!editor) return;
    editor.view.dom.setAttribute('spellcheck', String(spellcheck));
  }, [editor, spellcheck]);

  // Sync editor content cleanly when active document changes
  const lastLoadedDocIdRef = useRef<string>(activeDoc.id);
  useEffect(() => {
    if (!editor) return;
    if (lastLoadedDocIdRef.current !== activeDoc.id) {
      lastLoadedDocIdRef.current = activeDoc.id;
      suppressHistoryTrackingRef.current = true;
      try {
        editor.commands.setContent(resolveDocContentForEditor(activeDoc, 0), { emitUpdate: false });
        editor.view.dispatch(editor.state.tr.setStoredMarks(null));
      } finally {
        suppressHistoryTrackingRef.current = false;
      }
      if (activeDoc.docKind === 'presentation') {
        setMeasuredPageCount(1);
      }
      undoStackRef.current = [];
      redoStackRef.current = [];
      setHistoryTick((t) => t + 1);
      setEditorTick((t) => t + 1);
      setActiveCommentId(null);
      setPendingCommentRange(null);
      setLinkFloating(null);
      setActiveBandEdit(null);
      setBandOptionsOpen(false);
      setBandNumMenu(null);
      setCopiedFormat(null);
      setCopiedSheetStyle(null);
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = 0;
      }
      if (!sharedDoc) saveActiveDocId(activeDoc.id);
    }
  }, [editor, activeDoc.id, activeDoc.content, activeDoc.docKind, sharedDoc, resolveDocContentForEditor]);

  // Real-time Cross-Tab BroadcastChannel Sync
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const channel = new BroadcastChannel('cakrawala_docs_sync');
    broadcastRef.current = channel;

    channel.onmessage = (event) => {
      const msg = event.data;
      if (!msg || msg.sender === TAB_ID || msg.type !== 'doc-updated') return;
      const incoming = msg.doc as DocumentRecord;

      setDocuments((prev) => {
        const exists = prev.some((d) => d.id === incoming.id);
        return exists
          ? prev.map((d) => (d.id === incoming.id ? incoming : d))
          : [incoming, ...prev];
      });

      if (incoming.id === activeDocIdRef.current && editor) {
        const currentJsonStr = JSON.stringify(
          composeFullDocJson(activeDocRef.current, editor.getJSON(), activeSlideIndexRef.current)
        );
        const incomingJsonStr = JSON.stringify(incoming.content);
        if (currentJsonStr !== incomingJsonStr) {
          editor.commands.setContent(
            resolveDocContentForEditor(incoming, activeSlideIndexRef.current),
            { emitUpdate: false }
          );
          setEditorTick((t) => t + 1);
        }
      }
    };

    return () => {
      channel.close();
      broadcastRef.current = null;
    };
  }, [editor, composeFullDocJson, resolveDocContentForEditor]);

  // Hashchange listener for opening shared links
  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseShareFromHash(window.location.hash);
      if (!parsed) {
        setRestrictedAccess(false);
        return;
      }
      if (parsed.kind === 'portable') {
        const p = parsed.payload.doc;
        if (p.share?.generalAccess === 'restricted') {
          setRestrictedAccess(true);
          return;
        }
        setRestrictedAccess(false);
        const rec = buildSharedDocumentRecord(p);
        const m = parsed.payload.mode;
        setSharedDoc(rec);
        setSharedAccessLock(m === 'viewing' || m === 'commenting' ? m : null);
        setMode(m);
        setOpenTabIds([rec.id]);
        setActiveTabId(rec.id);
        if (editor) editor.commands.setContent(resolveDocContentForEditor(rec, 0), { emitUpdate: false });
      } else if (parsed.kind === 'local') {
        const target = documentsRef.current.find((d) => d.id === parsed.docId && !d.trashed);
        if (!target || target.share?.generalAccess === 'restricted') {
          setRestrictedAccess(true);
          return;
        }
        setRestrictedAccess(false);
        setSharedDoc(null);
        setActiveDocId(parsed.docId);
        setOpenTabIds((prev) => (prev.includes(parsed.docId) ? prev : [...prev, parsed.docId]));
        setActiveTabId(parsed.docId);
        setSharedAccessLock(
          parsed.mode === 'viewing' || parsed.mode === 'commenting' ? parsed.mode : null
        );
        setMode(parsed.mode);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [editor]);

  // Format Painter mouseup application
  useEffect(() => {
    if (!copiedFormat || !editor || mode !== 'editing') return;
    const dom = editor.view.dom;
    const handleMouseUp = () => {
      const { from, to } = editor.state.selection;
      if (to <= from) return;
      const chain = editor.chain().focus();
      if (copiedFormat.bold) chain.setBold();
      else chain.unsetBold();
      if (copiedFormat.italic) chain.setItalic();
      else chain.unsetItalic();
      if (copiedFormat.underline) chain.setUnderline();
      else chain.unsetUnderline();
      if (copiedFormat.strike) chain.setStrike();
      else chain.unsetStrike();
      if (copiedFormat.code) chain.setCode();
      else chain.unsetCode();
      if (copiedFormat.color) chain.setColor(copiedFormat.color);
      else chain.unsetColor();
      if (copiedFormat.fontFamily) chain.setFontFamily(copiedFormat.fontFamily);
      else chain.unsetFontFamily();
      if (copiedFormat.fontSize) chain.setFontSize(copiedFormat.fontSize);
      else chain.unsetFontSize();
      if (copiedFormat.highlight) chain.setHighlight({ color: copiedFormat.highlight });
      else chain.unsetHighlight();
      chain.run();
      setCopiedFormat(null);
      notify('Applied copied formatting');
    };
    dom.addEventListener('mouseup', handleMouseUp);
    return () => dom.removeEventListener('mouseup', handleMouseUp);
  }, [copiedFormat, editor, mode, notify]);

  const effectiveScale = useMemo(() => {
    if (activeDoc.docKind === 'presentation' && zoom === 100) {
      const orientedDims = resolveOrientedDimensions(activeDoc.pageSetup);
      const availW = Math.max(320, deskSize.width - 48);
      const availH = Math.max(240, deskSize.height - 36);
      const fitRatio = Math.min(
        availW / Math.max(1, orientedDims.widthPx),
        availH / Math.max(1, orientedDims.heightPx)
      );
      return Math.min(1, Math.max(0.4, Number(fitRatio.toFixed(4))));
    }
    return zoom / 100;
  }, [activeDoc.docKind, activeDoc.pageSetup, zoom, deskSize]);

  // Sync Pagination Config with active Paper Size, Orientation, Margins, Header/Footer & Zoom
  const { effectivePadTopPx, effectivePadBottomPx, headerBandHeightPx, footerBandHeightPx } = useMemo(() => {
    const isSheet = activeDoc.docKind === 'spreadsheet';
    const isPpt = activeDoc.docKind === 'presentation';
    if (isSheet) {
      return { effectivePadTopPx: 0, effectivePadBottomPx: 0, headerBandHeightPx: 0, footerBandHeightPx: 0 };
    }
    const orientedDims = resolveOrientedDimensions(activeDoc.pageSetup);
    const scaleFactor = effectiveScale;
    const minH = activeDoc.pageSetup.pageless ? 680 : Math.round(orientedDims.heightPx * scaleFactor);
    const baseTop = Math.round(activeDoc.pageSetup.margins.top * 96 * scaleFactor);
    const baseBottom = Math.round(activeDoc.pageSetup.margins.bottom * 96 * scaleFactor);

    const minBandH = Math.round(80 * scaleFactor);
    const maxBandH = Math.max(Math.round(240 * scaleFactor), Math.round(minH * 0.78));
    const computeBandH = (marginPx: number) =>
      Math.max(minBandH, Math.min(maxBandH, Math.round(Math.max(marginPx * 0.85, minH * 0.072))));

    const hf = activeDoc.headerFooter;
    const hText = resolveUnifiedBand(hf, 'header', 1).text;
    const fText = resolveUnifiedBand(hf, 'footer', 1).text;
    const hLines = Math.max(
      hText.split('\n').length,
      hf.differentFirstPage ? (hf.headerText || '').split('\n').length : 1
    );
    const fLines = Math.max(
      fText.split('\n').length,
      hf.differentFirstPage ? (hf.footerText || '').split('\n').length : 1
    );
    const bandFontEst = Math.max(11, Math.min(14, Math.round(11.5 * scaleFactor)));
    const bandLineEst = Math.round(bandFontEst * 1.45);
    const outerAnchorPad = Math.round(48 * scaleFactor);
    const innerClearPad = Math.round(12 * scaleFactor);

    const hVisualPx = Math.max(hLines * bandLineEst, hText.trim().length > 0 || hLines > 1 ? bandMeasuredPx.header : 0);
    const fVisualPx = Math.max(fLines * bandLineEst, fText.trim().length > 0 || fLines > 1 ? bandMeasuredPx.footer : 0);

    const hBandH = Math.max(
      computeBandH(baseTop),
      Math.min(maxBandH, outerAnchorPad + hVisualPx + innerClearPad)
    );
    const fBandH = Math.max(
      computeBandH(baseBottom),
      Math.min(maxBandH, outerAnchorPad + fVisualPx + innerClearPad)
    );

    if (isPpt) {
      return {
        effectivePadTopPx: baseTop,
        effectivePadBottomPx: baseBottom,
        headerBandHeightPx: hBandH,
        footerBandHeightPx: fBandH,
      };
    }

    // Equal Header & Footer band heights; anchor body text just beneath Header while staying covered behind strip
    const defaultNormTop =
      activeDoc.pageSetup.marginPreset === 'normal' ? Math.round(86 * scaleFactor) : baseTop;
    const defaultNormBottom =
      activeDoc.pageSetup.marginPreset === 'normal' ? Math.round(86 * scaleFactor) : baseBottom;
    const anchorBehindHeaderBar =
      activeDoc.pageSetup.margins.top <= 0 ? 0 : hBandH + Math.round(6 * scaleFactor);
    const anchorBehindFooterBar =
      activeDoc.pageSetup.margins.bottom <= 0 ? 0 : fBandH + Math.round(6 * scaleFactor);
    const computedTop =
      activeDoc.pageSetup.margins.top <= 0 ? 0 : Math.max(defaultNormTop, anchorBehindHeaderBar);
    const computedBottom =
      activeDoc.pageSetup.margins.bottom <= 0 ? 0 : Math.max(defaultNormBottom, anchorBehindFooterBar);

    return {
      effectivePadTopPx: computedTop,
      effectivePadBottomPx: computedBottom,
      headerBandHeightPx: hBandH,
      footerBandHeightPx: fBandH,
    };
  }, [activeDoc, zoom, effectiveScale, mode, activeBandEdit, bandMeasuredPx]);

  useLayoutEffect(() => {
    if (
      isWelcomeActive ||
      activeDoc.docKind === 'spreadsheet' ||
      activeDoc.docKind === 'presentation'
    ) {
      return;
    }
    const measureBand = (pos: 'header' | 'footer'): number => {
      const ta = document.querySelector(
        `textarea[data-band-pos="${pos}"]`
      ) as HTMLTextAreaElement | null;
      if (ta) {
        ta.style.height = '0px';
        const h = ta.scrollHeight;
        ta.style.height = `${h}px`;
        return h;
      }
      const span = document.querySelector(
        `[data-band="${pos}-1"] [data-band-text="true"]`
      ) as HTMLElement | null;
      if (span) {
        return Math.round(span.getBoundingClientRect().height);
      }
      return 0;
    };
    const hPx = measureBand('header');
    const fPx = measureBand('footer');
    setBandMeasuredPx((prev) =>
      prev.header === hPx && prev.footer === fPx ? prev : { header: hPx, footer: fPx }
    );
  }, [
    isWelcomeActive,
    activeDoc.id,
    activeDoc.docKind,
    activeDoc.headerFooter,
    activeDoc.pageSetup,
    activeBandEdit,
    zoom,
  ]);

  useEffect(() => {
    if (!editor || isWelcomeActive) return;
    const isSheet = activeDoc.docKind === 'spreadsheet';
    const isPpt = activeDoc.docKind === 'presentation';
    const noPagination = activeDoc.pageSetup.pageless || isSheet || isPpt;
    if (noPagination) {
      setMeasuredPageCount(1);
    }
    const orientedDims = resolveOrientedDimensions(activeDoc.pageSetup);
    const baseHeight = orientedDims.heightPx;
    const scaleFactor = effectiveScale;
    const scaledPageHeight = Math.round(baseHeight * scaleFactor);

    const rafId = window.requestAnimationFrame(() => {
      editor.commands.updatePaginationConfig({
        enabled: !noPagination,
        pageHeightPx: scaledPageHeight,
        padTopPx: isPpt ? 0 : effectivePadTopPx,
        padBottomPx: isPpt ? 0 : effectivePadBottomPx,
        pageGapPx: 20,
      });
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [
    editor,
    isWelcomeActive,
    activeDoc.id,
    activeDoc.docKind,
    activeDoc.pageSetup,
    zoom,
    effectiveScale,
    effectivePadTopPx,
    effectivePadBottomPx,
  ]);

  // Comment Workflow
  const handleStartComment = useCallback(() => {
    if (!editor || mode === 'viewing' || isWelcomeActive) return;
    const { from, to } = editor.state.selection;
    const quote = to > from ? editor.state.doc.textBetween(from, to, ' ').trim() : '';
    setPendingCommentRange({ from, to, quote });
    setRightPanel('comments');
  }, [editor, mode, isWelcomeActive]);

  const recordPageSetupHistory = useCallback((before: PageSetup, after: PageSetup) => {
    if (JSON.stringify(before) === JSON.stringify(after)) return;
    undoStackRef.current.push({
      kind: 'pageSetup',
      before: structuredClone(before),
      after: structuredClone(after),
    });
    if (undoStackRef.current.length > 100) undoStackRef.current.shift();
    redoStackRef.current = [];
    setHistoryTick((t) => t + 1);
  }, []);

  const handleUndo = useCallback(() => {
    if (!editor || mode !== 'editing' || isWelcomeActive) return;
    const stack = undoStackRef.current;
    if (stack.length > 0) {
      const action = stack.pop()!;
      redoStackRef.current.push(action);
      setHistoryTick((t) => t + 1);
      if (action.kind === 'pageSetup') {
        updateActiveDoc((d) => ({ ...d, pageSetup: structuredClone(action.before) }));
      } else {
        suppressHistoryTrackingRef.current = true;
        try {
          editor.chain().focus().undo().run();
        } finally {
          suppressHistoryTrackingRef.current = false;
        }
      }
      return;
    }
    if (editor.can().undo()) {
      suppressHistoryTrackingRef.current = true;
      try {
        editor.chain().focus().undo().run();
      } finally {
        suppressHistoryTrackingRef.current = false;
      }
    }
  }, [editor, mode, isWelcomeActive, updateActiveDoc]);

  const handleRedo = useCallback(() => {
    if (!editor || mode !== 'editing' || isWelcomeActive) return;
    const rStack = redoStackRef.current;
    if (rStack.length > 0) {
      const action = rStack.pop()!;
      undoStackRef.current.push(action);
      setHistoryTick((t) => t + 1);
      if (action.kind === 'pageSetup') {
        updateActiveDoc((d) => ({ ...d, pageSetup: structuredClone(action.after) }));
      } else {
        suppressHistoryTrackingRef.current = true;
        try {
          editor.chain().focus().redo().run();
        } finally {
          suppressHistoryTrackingRef.current = false;
        }
      }
      return;
    }
    if (editor.can().redo()) {
      suppressHistoryTrackingRef.current = true;
      try {
        editor.chain().focus().redo().run();
      } finally {
        suppressHistoryTrackingRef.current = false;
      }
    }
  }, [editor, mode, isWelcomeActive, updateActiveDoc]);

  const loadActiveSlideIntoEditor = useCallback(
    (slideNodes: JSONContent[]) => {
      if (!editor) return;
      const nextContent: JSONContent = {
        type: 'doc',
        content: stripPageBreaksFromNodes(slideNodes),
      };
      suppressHistoryTrackingRef.current = true;
      try {
        editor.commands.setContent(nextContent, { emitUpdate: false });
        editor.view.dispatch(editor.state.tr.setStoredMarks(null));
      } finally {
        suppressHistoryTrackingRef.current = false;
      }
      setMeasuredPageCount(1);
      setEditorTick((t) => t + 1);
    },
    [editor]
  );

  // Flush pending editor edits & create session version snapshot
  const flushActiveSessionEdits = useCallback(() => {
    if (isWelcomeActive || !editor || mode !== 'editing' || sharedDoc) return;
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    const liveJson = editor.getJSON();
    const slideIdx = activeSlideIndexRef.current;
    updateActiveDoc((d) => {
      const fullJson = composeFullDocJson(d, liveJson, slideIdx);
      return {
        ...d,
        content: fullJson,
        versions: appendEditVersionIfChanged(d, fullJson, 'Edited in session'),
      };
    });
    setSaveState('saved');
  }, [
    isWelcomeActive,
    editor,
    mode,
    sharedDoc,
    updateActiveDoc,
    appendEditVersionIfChanged,
    composeFullDocJson,
  ]);

  const resetSettingsForNewDocument = useCallback(() => {
    setZoom(100);
    setDarkPaper(false);
    setShowRuler(true);
    setSpellcheck(true);
    setFocusMode(false);
    setCopiedFormat(null);
    setCopiedSheetStyle(null);
    setActiveBandEdit(null);
    setBandOptionsOpen(false);
    setBandNumMenu(null);
    setFindOpen(false);
    setPageSetupOpen(false);
    setHeaderFooterOpen(false);
    setPendingCommentRange(null);
    setActiveCommentId(null);
    setSheetSelection({ anchorRow: 0, anchorCol: 0, focusRow: 0, focusCol: 0 });
    if (editor) {
      try {
        editor.view.dispatch(editor.state.tr.setStoredMarks(null));
      } catch {
        // ignore if view unmounted
      }
    }
  }, [editor]);

  // Document Operations
  const createFromTemplate = useCallback(
    (tpl: DocumentTemplate, generatedOverride?: { title: string; content: JSONContent }) => {
      flushActiveSessionEdits();
      resetSettingsForNewDocument();
      const created = createDocumentFromTemplate(tpl);
      if (!tpl.pageSetup) {
        created.pageSetup = structuredClone(DEFAULT_PAGE_SETUP);
      }
      if (!tpl.headerFooter) {
        created.headerFooter = structuredClone(DEFAULT_HEADER_FOOTER);
      }
      if (generatedOverride) {
        created.title = generatedOverride.title;
        created.content = structuredClone(generatedOverride.content);
        created.versions = [
          createVersionSnapshot(
            created,
            `Generated with Groq AI (${tpl.name})`,
            'Generated automatically via Groq AI'
          ),
        ];
      }
      setSharedDoc(null);
      setSharedAccessLock(null);
      setRestrictedAccess(false);
      if (window.location.hash) window.location.hash = '';
      setDocuments((prev) => {
        const next = [created, ...prev];
        saveDocuments(next);
        return next;
      });
      lastAutoVersionAtRef.current = Date.now();
      setMode('editing');
      if (created.docKind === 'presentation') {
        setLeftSidebarView('explorer');
        if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
          setLeftSidebarOpen(true);
          setRightPanel('inspector');
        }
      }
      activateTab(created.id);
      notify(`Created "${created.title}"`);
    },
    [flushActiveSessionEdits, resetSettingsForNewDocument, activateTab, notify]
  );

  const handlePickTemplate = useCallback(
    (tpl: DocumentTemplate) => {
      if (tpl.id === 'blank') {
        createFromTemplate(tpl);
      } else {
        setPendingAiTemplate(tpl);
      }
    },
    [createFromTemplate]
  );

  const handleSelectDoc = useCallback(
    (id: string) => {
      if (id !== activeDocId) {
        flushActiveSessionEdits();
      }
      setSharedDoc(null);
      setSharedAccessLock(null);
      setRestrictedAccess(false);
      if (window.location.hash) window.location.hash = '';
      lastAutoVersionAtRef.current = Date.now();
      setMode('editing');
      activateTab(id);
    },
    [activeDocId, flushActiveSessionEdits, activateTab]
  );

  const handleCloseTab = useCallback(
    (tabId: string) => {
      if (tabId === activeDocId && tabId !== WELCOME_TAB_ID) {
        flushActiveSessionEdits();
      }
      setOpenTabIds((prev) => {
        const idx = prev.indexOf(tabId);
        const remaining = prev.filter((id) => id !== tabId);

        if (remaining.length === 0) {
          if (sharedDoc) {
            return prev;
          }
          setActiveTabId(WELCOME_TAB_ID);
          return [WELCOME_TAB_ID];
        }

        if (activeTabId === tabId) {
          const fallback = remaining[Math.max(0, idx - 1)] || remaining[0];
          if (fallback !== WELCOME_TAB_ID) {
            setActiveDocId(fallback);
          }
          setActiveTabId(fallback);
        }
        return remaining;
      });
    },
    [activeDocId, activeTabId, flushActiveSessionEdits, sharedDoc]
  );

  const handleOpenSearchMatch = useCallback(
    (docId: string, searchQuery: string) => {
      handleSelectDoc(docId);
      setTimeout(() => {
        setFindWithReplace(false);
        setFindOpen(true);
        if (editor && searchQuery.trim()) {
          editor.commands.setSearchTerm(searchQuery.trim());
        }
      }, 60);
    },
    [handleSelectDoc, editor]
  );

  const handleRestoreVersionAndOpen = useCallback(
    (docId: string, versionId: string) => {
      flushActiveSessionEdits();
      const targetDoc = documents.find((d) => d.id === docId);
      const targetVer = targetDoc?.versions.find((v) => v.id === versionId);
      if (!targetDoc || !targetVer) return;
      const backup = createVersionSnapshot(
        targetDoc,
        'Auto-backup before restore',
        `Saved before restoring “${targetVer.name || 'previous version'}”`
      );
      const restoredContent = structuredClone(targetVer.content);
      setDocuments((prev) => {
        const next = prev.map((d) =>
          d.id === docId
            ? {
                ...d,
                title: targetVer.title,
                content: restoredContent,
                updatedAt: new Date().toISOString(),
                versions: [backup, ...d.versions].slice(0, 50),
              }
            : d
        );
        saveDocuments(next);
        return next;
      });
      lastLoadedDocIdRef.current = docId;
      activeSlideIndexRef.current = 0;
      setActiveSlideIndex(0);
      if (editor) {
        editor.commands.setContent(
          resolveDocContentForEditor({ ...targetDoc, content: restoredContent }, 0),
          { emitUpdate: false }
        );
      }
      setMode('editing');
      activateTab(docId);
      setEditorTick((t) => t + 1);
      notify(`Restored "${targetVer.name || 'selected version'}"`);
    },
    [documents, editor, flushActiveSessionEdits, activateTab, notify]
  );

  const handleDuplicateDoc = useCallback(
    (id: string) => {
      flushActiveSessionEdits();
      const target = documents.find((d) => d.id === id);
      if (!target) return;
      const copy = duplicateDocumentRecord(target);
      setDocuments((prev) => {
        const next = [copy, ...prev];
        saveDocuments(next);
        return next;
      });
      setMode('editing');
      activateTab(copy.id);
      notify(`Created "${copy.title}"`);
    },
    [documents, flushActiveSessionEdits, activateTab, notify]
  );

  const handleTrashDoc = useCallback(
    (id: string) => {
      const nonTrashed = documents.filter((d) => !d.trashed && d.id !== id);
      setDocuments((prev) => {
        const next = prev.map((d) => (d.id === id ? { ...d, trashed: true } : d));
        saveDocuments(next);
        return next;
      });

      setOpenTabIds((prev) => {
        const remaining = prev.filter((tid) => tid !== id);
        if (remaining.length === 0) {
          if (nonTrashed.length > 0) {
            setActiveDocId(nonTrashed[0].id);
            setActiveTabId(nonTrashed[0].id);
            return [WELCOME_TAB_ID, nonTrashed[0].id];
          }
          setActiveTabId(WELCOME_TAB_ID);
          return [WELCOME_TAB_ID];
        }
        if (activeTabId === id) {
          const fallback = remaining[remaining.length - 1];
          if (fallback !== WELCOME_TAB_ID) setActiveDocId(fallback);
          setActiveTabId(fallback);
        }
        return remaining;
      });

      if (activeDocId === id && nonTrashed.length > 0) {
        setActiveDocId(nonTrashed[0].id);
      }
      notify('Moved document to Trash');
    },
    [documents, activeDocId, activeTabId, notify]
  );

  const handleImportChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      flushActiveSessionEdits();
      notify(`Importing "${file.name}"…`);
      const { importDocumentFile } = await import('./utils/importFiles');
      const result = await importDocumentFile(file);

      let newDoc: DocumentRecord;
      if (result.record) {
        newDoc = result.record;
      } else {
        newDoc = createDocumentFromTemplate(BLANK_DOCUMENT_TEMPLATE);
        newDoc.title = result.title;
        newDoc.content = result.content;
        if (result.pageSetup) newDoc.pageSetup = result.pageSetup;
        if (result.headerFooter) newDoc.headerFooter = result.headerFooter;
        newDoc.versions = [
          createVersionSnapshot(newDoc, `Imported “${file.name}”`, 'Imported from file'),
        ];
      }

      setSharedDoc(null);
      setSharedAccessLock(null);
      setRestrictedAccess(false);
      if (window.location.hash) window.location.hash = '';
      setDocuments((prev) => {
        const next = [newDoc, ...prev];
        saveDocuments(next);
        return next;
      });
      lastAutoVersionAtRef.current = Date.now();
      setMode('editing');
      activateTab(newDoc.id);

      if (!newDoc.pageSetup.pageless && scrollContainerRef.current) {
        const orientedDims = resolveOrientedDimensions(newDoc.pageSetup);
        const targetW = orientedDims.widthPx;
        const availW = Math.max(480, scrollContainerRef.current.clientWidth - 64);
        if (targetW > availW) {
          const fit = Math.max(50, Math.floor(((availW / targetW) * 100) / 5) * 5);
          setZoom(fit);
        } else {
          setZoom(100);
        }
      }

      notify(`Imported "${file.name}" preserving layout`);
    } catch (err: any) {
      console.error(err);
      notify(err?.message || 'Failed to import file');
    }
  };

  const handleJumpToPos = useCallback(
    (pos: number) => {
      if (!editor) return;
      if (isWelcomeActive) activateTab(activeDoc.id);
      const safePos = Math.min(Math.max(1, pos + 1), Math.max(1, editor.state.doc.content.size - 1));
      editor.chain().focus().setTextSelection(safePos).run();
      try {
        const domInfo = editor.view.domAtPos(safePos);
        const el =
          domInfo.node instanceof HTMLElement ? domInfo.node : domInfo.node.parentElement;
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } catch {
        // ignore
      }
    },
    [editor, isWelcomeActive, activeDoc.id, activateTab]
  );

  const handleSubmitNewComment = (text: string) => {
    if (!editor || !pendingCommentRange || mode === 'viewing') return;
    const cid = generateId('cmt');
    if (pendingCommentRange.to > pendingCommentRange.from) {
      editor
        .chain()
        .focus()
        .setTextSelection({ from: pendingCommentRange.from, to: pendingCommentRange.to })
        .setComment(cid)
        .run();
    }
    const newComment: DocumentComment = {
      id: cid,
      quote: pendingCommentRange.quote,
      author: getLocalAuthorName(),
      authorColor: '#2563EB',
      content: text,
      createdAt: new Date().toISOString(),
      resolved: false,
      replies: [],
    };
    const rawJson = editor.getJSON();
    const slideIdx = activeSlideIndexRef.current;
    updateActiveDoc((d) => ({
      ...d,
      content: composeFullDocJson(d, rawJson, slideIdx),
      comments: [newComment, ...d.comments],
    }));
    setPendingCommentRange(null);
    setActiveCommentId(cid);
  };

  const handleSelectComment = (commentId: string) => {
    setActiveCommentId(commentId);
    if (!editor) return;
    let foundPos: number | null = null;
    editor.state.doc.descendants((node, pos) => {
      if (foundPos !== null) return false;
      if (node.marks.some((m) => m.type.name === 'comment' && m.attrs.commentId === commentId)) {
        foundPos = pos;
        return false;
      }
      return true;
    });
    if (foundPos !== null) {
      try {
        const domAtPos = editor.view.domAtPos(foundPos);
        const el =
          domAtPos.node instanceof HTMLElement
            ? domAtPos.node
            : domAtPos.node.parentElement;
        const span = el?.closest(`[data-comment-id="${commentId}"]`) || el;
        span?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        span?.classList.add('comment-active-flash');
        setTimeout(() => span?.classList.remove('comment-active-flash'), 1200);
      } catch {
        // ignore
      }
    }
  };

  // Export & Actions
  const getLiveDocForExport = (): DocumentRecord => ({
    ...activeDoc,
    content:
      activeDoc.docKind === 'spreadsheet' && activeDoc.spreadsheet
        ? spreadsheetToJsonTable(activeDoc.spreadsheet)
        : editor
        ? composeFullDocJson(activeDoc, editor.getJSON(), activeSlideIndexRef.current)
        : activeDoc.content,
  });

  const handleDownloadDocx = async () => {
    try {
      notify('Generating Word document (.docx)…');
      const { exportAsDocx } = await import('./utils/exportDocx');
      await exportAsDocx(getLiveDocForExport());
      notify('Downloaded .docx');
    } catch (err) {
      console.error(err);
      notify('Could not generate .docx file');
    }
  };

  const handleDownloadPdf = async () => {
    try {
      notify('Generating vector PDF…');
      const { exportAsPdf } = await import('./utils/exportPdf');
      await exportAsPdf(getLiveDocForExport());
      notify('Downloaded .pdf');
    } catch (err) {
      console.error(err);
      notify('Could not generate .pdf file');
    }
  };

  const handleDownloadPptx = async () => {
    try {
      notify('Generating PowerPoint slides (.pptx)…');
      const { exportAsPptx } = await import('./utils/exportPptx');
      await exportAsPptx(getLiveDocForExport());
      notify('Downloaded .pptx');
    } catch (err) {
      console.error(err);
      notify('Could not generate .pptx file');
    }
  };

  const handleDownloadCsv = () => {
    exportAsCsv(getLiveDocForExport());
    notify('Downloaded .csv');
  };

  const handleCreateFormat = useCallback(
    (kind: DocumentKind) => {
      flushActiveSessionEdits();
      resetSettingsForNewDocument();
      const preset = createStarterFormatTemplate(kind);
      const created = createDocumentFromTemplate(BLANK_DOCUMENT_TEMPLATE);
      created.title = preset.title;
      created.docKind = preset.docKind;
      created.content = structuredClone(preset.content);
      created.headerFooter = structuredClone(DEFAULT_HEADER_FOOTER);
      created.pageSetup = preset.pageSetup
        ? structuredClone(preset.pageSetup)
        : structuredClone(DEFAULT_PAGE_SETUP);
      if (preset.spreadsheet) created.spreadsheet = structuredClone(preset.spreadsheet);
      created.versions = [
        createVersionSnapshot(created, `Created ${kind}`, 'New workspace file'),
      ];
      setSharedDoc(null);
      setSharedAccessLock(null);
      setRestrictedAccess(false);
      if (window.location.hash) window.location.hash = '';
      setDocuments((prev) => {
        const next = [created, ...prev];
        saveDocuments(next);
        return next;
      });
      lastAutoVersionAtRef.current = Date.now();
      setMode('editing');
      if (created.docKind === 'presentation') {
        setLeftSidebarView('explorer');
        if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
          setLeftSidebarOpen(true);
          setRightPanel('inspector');
        }
      }
      activateTab(created.id);
      notify(`Created "${created.title}"`);
    },
    [flushActiveSessionEdits, resetSettingsForNewDocument, activateTab, notify]
  );

  const handleToggleFormatPainter = () => {
    if (!editor || mode !== 'editing') return;
    if (copiedFormat) {
      setCopiedFormat(null);
      return;
    }
    const ts = editor.getAttributes('textStyle') || {};
    const hl = editor.getAttributes('highlight') || {};
    setCopiedFormat({
      bold: editor.isActive('bold'),
      italic: editor.isActive('italic'),
      underline: editor.isActive('underline'),
      strike: editor.isActive('strike'),
      code: editor.isActive('code'),
      color: ts.color || null,
      fontFamily: ts.fontFamily || null,
      fontSize: ts.fontSize || null,
      highlight: hl.color || null,
    });
    notify('Format copied — select target text to apply');
  };

  const handleToggleLeftView = useCallback(
    (view: ActivityView) => {
      if (focusMode) setFocusMode(false);
      if (leftSidebarOpen && leftSidebarView === view) {
        setLeftSidebarOpen(false);
      } else {
        setLeftSidebarView(view);
        setLeftSidebarOpen(true);
      }
    },
    [focusMode, leftSidebarOpen, leftSidebarView]
  );

  const handleToggleRightPanel = useCallback(
    (tab: RightInspectorTab = 'inspector') => {
      if (focusMode) setFocusMode(false);
      setRightPanel((prev) => (prev === tab ? null : tab));
    },
    [focusMode]
  );

  const openCommandPaletteWith = useCallback((prefix: '' | '>' | '@' = '') => {
    setCommandPalettePrefix(prefix);
    setCommandPaletteOpen(true);
  }, []);

  // Global Keyboard Shortcuts (capture phase)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();

      if (e.altKey && !mod && e.key === '/') {
        e.preventDefault();
        e.stopPropagation();
        openCommandPaletteWith('>');
        return;
      }

      if (e.altKey && !mod && key === 'w') {
        e.preventDefault();
        e.stopPropagation();
        handleCloseTab(activeTabId);
        return;
      }

      if (!mod) return;

      const targetEl = e.target instanceof Element ? e.target : null;
      const inExternalInput =
        Boolean(targetEl?.closest('input, textarea')) && !targetEl?.closest('.ProseMirror');

      if (!inExternalInput && mode === 'editing' && !isWelcomeActive) {
        if (key === 'z' && !e.shiftKey) {
          e.preventDefault();
          e.stopPropagation();
          handleUndo();
          return;
        }
        if (key === 'y' || (key === 'z' && e.shiftKey)) {
          e.preventDefault();
          e.stopPropagation();
          handleRedo();
          return;
        }
      }

      if (e.altKey && key === 'n') {
        e.preventDefault();
        e.stopPropagation();
        setNewBlankChooserOpen(true);
      } else if (e.shiftKey && key === 'p') {
        e.preventDefault();
        e.stopPropagation();
        if (commandPaletteOpen && commandPalettePrefix === '>') {
          setCommandPaletteOpen(false);
        } else {
          openCommandPaletteWith('>');
        }
      } else if (key === 'p' && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        e.stopPropagation();
        if (commandPaletteOpen && commandPalettePrefix === '') {
          setCommandPaletteOpen(false);
        } else {
          openCommandPaletteWith('');
        }
      } else if (e.shiftKey && key === 'o') {
        e.preventDefault();
        e.stopPropagation();
        openCommandPaletteWith('@');
      } else if (e.shiftKey && key === 'b') {
        e.preventDefault();
        e.stopPropagation();
        setLeftSidebarOpen((v) => !v);
      } else if (e.shiftKey && key === 'e') {
        e.preventDefault();
        e.stopPropagation();
        setLeftSidebarView('explorer');
        setLeftSidebarOpen(true);
      } else if (e.shiftKey && key === 'f') {
        e.preventDefault();
        e.stopPropagation();
        setLeftSidebarView('search');
        setLeftSidebarOpen(true);
      } else if (key === 'j' && !isWelcomeActive && activeDoc.docKind === 'presentation') {
        e.preventDefault();
        e.stopPropagation();
        setBottomPanelOpen((v) => !v);
      } else if (key === ',' && !e.shiftKey) {
        e.preventDefault();
        e.stopPropagation();
        setSettingsOpen((v) => !v);
      } else if (key === 'f' && !e.shiftKey && !isWelcomeActive) {
        e.preventDefault();
        e.stopPropagation();
        setFindWithReplace(false);
        setFindOpen(true);
      } else if (key === 'h' && mode === 'editing' && !isWelcomeActive) {
        e.preventDefault();
        e.stopPropagation();
        setFindWithReplace(true);
        setFindOpen(true);
      } else if (key === 'k' && mode === 'editing' && !isWelcomeActive) {
        e.preventDefault();
        e.stopPropagation();
        setLinkDialogOpen(true);
      } else if (
        key === 'enter' &&
        !e.shiftKey &&
        !e.altKey &&
        !isWelcomeActive &&
        activeDocRef.current.docKind === 'presentation' &&
        mode === 'editing'
      ) {
        e.preventDefault();
        e.stopPropagation();
        handleAddSlideRef.current();
      } else if (key === 's' && !isWelcomeActive) {
        e.preventDefault();
        e.stopPropagation();
        if (editor && mode === 'editing') {
          const json = composeFullDocJson(activeDoc, editor.getJSON(), activeSlideIndexRef.current);
          const snap = createVersionSnapshot({ ...activeDoc, content: json }, 'Manual save (Ctrl+S)');
          updateActiveDoc((d) => ({
            ...d,
            content: json,
            editHistory: appendEditHistory(d, 'Manual checkpoint (Ctrl+S)'),
            versions: [snap, ...d.versions].slice(0, 40),
          }));
          setSaveState('saved');
          notify('Saved & created version snapshot');
        }
      } else if (e.shiftKey && key === 'c' && !isWelcomeActive) {
        e.preventDefault();
        e.stopPropagation();
        setWordCountOpen(true);
      } else if (e.altKey && key === 'm' && mode !== 'viewing' && !isWelcomeActive) {
        e.preventDefault();
        e.stopPropagation();
        handleStartComment();
      } else if (key === '/') {
        e.preventDefault();
        e.stopPropagation();
        setShortcutsOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [
    editor,
    mode,
    isWelcomeActive,
    activeTabId,
    activeDoc,
    sharedAccessLock,
    updateActiveDoc,
    notify,
    handleStartComment,
    handleUndo,
    handleRedo,
    handleCloseTab,
    createFromTemplate,
    openCommandPaletteWith,
    commandPaletteOpen,
    commandPalettePrefix,
  ]);

  // CapsLock casing sync + outside-click close for page-number format menu
  useEffect(() => {
    const handleCapsSync = (e: KeyboardEvent | MouseEvent) => {
      if (typeof e.getModifierState !== 'function') return;
      const nextCaps = Boolean(e.getModifierState('CapsLock'));
      setCapsLockOn(nextCaps);
      if ('key' in e && e.type === 'keyup' && e.key === 'CapsLock') {
        if (mode !== 'editing' || isWelcomeActive) return;
        const hf = activeDoc.headerFooter;
        if (editor?.isFocused && editor.isActive('orderedList')) {
          const curType = String(editor.getAttributes('orderedList')?.type || '1');
          const toggledType = applyCapsLockToListType(curType, nextCaps);
          if (toggledType !== curType) {
            editor.chain().focus().updateAttributes('orderedList', { type: toggledType }).run();
          }
          return;
        }
        if (
          hf.showPageNumbers &&
          (!editor?.isFocused ||
            activeBandEdit !== null ||
            bandNumMenu !== null ||
            rightPanel === 'inspector')
        ) {
          const curFmt = hf.pageNumberFormat || 'arabic';
          const nextFmt = applyCapsLockToFormat(curFmt, nextCaps);
          if (nextFmt !== curFmt) {
            updateActiveDoc((d) => ({
              ...d,
              headerFooter: { ...d.headerFooter, pageNumberFormat: nextFmt },
            }));
          }
        }
      }
    };
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as Element | null;
      if (!target?.closest('[data-band-num-wrap="true"]')) {
        setBandNumMenu(null);
      }
    };
    window.addEventListener('keydown', handleCapsSync, true);
    window.addEventListener('keyup', handleCapsSync, true);
    window.addEventListener('mousedown', handleCapsSync, true);
    window.addEventListener('mousedown', handleOutsideClick);
    return () => {
      window.removeEventListener('keydown', handleCapsSync, true);
      window.removeEventListener('keyup', handleCapsSync, true);
      window.removeEventListener('mousedown', handleCapsSync, true);
      window.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [
    mode,
    isWelcomeActive,
    activeDoc.headerFooter,
    editor,
    activeBandEdit,
    bandNumMenu,
    rightPanel,
    updateActiveDoc,
  ]);

  // Sash Resize Handler
  const startSashResize = useCallback(
    (target: 'left' | 'right' | 'bottom', e: React.MouseEvent) => {
      e.preventDefault();
      const startX = e.clientX;
      const startY = e.clientY;
      const initLeft = leftSidebarWidth;
      const initRight = rightSidebarWidth;
      const initBottom = bottomPanelHeight;
      setDraggingSash(target);

      const onMove = (ev: MouseEvent) => {
        if (target === 'left') {
          setLeftSidebarWidth(Math.min(420, Math.max(210, initLeft + (ev.clientX - startX))));
        } else if (target === 'right') {
          setRightSidebarWidth(Math.min(440, Math.max(250, initRight - (ev.clientX - startX))));
        } else {
          setBottomPanelHeight(Math.min(420, Math.max(140, initBottom - (ev.clientY - startY))));
        }
      };
      const onUp = () => {
        setDraggingSash(null);
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
      };
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    },
    [leftSidebarWidth, rightSidebarWidth, bottomPanelHeight]
  );

  const canDownload = !sharedAccessLock || activeDoc.share.allowDownload;

  const activeSpreadsheetData = useMemo(
    () => ensureSpreadsheetData(activeDoc.spreadsheet, activeDoc.content),
    [activeDoc.spreadsheet, activeDoc.content]
  );

  const updateSpreadsheetData = useCallback(
    (updater: (prev: SpreadsheetData) => SpreadsheetData) => {
      if (mode !== 'editing') return;
      updateActiveDoc((doc) => {
        const cur = ensureSpreadsheetData(doc.spreadsheet, doc.content);
        const nextSheet = updater(cur);
        return {
          ...doc,
          spreadsheet: nextSheet,
        };
      });
    },
    [mode, updateActiveDoc]
  );

  const handleSheetStyle = useCallback(
    (patch: Partial<SpreadsheetCellStyle>) => {
      const r1 = Math.min(sheetSelection.anchorRow, sheetSelection.focusRow);
      const r2 = Math.max(sheetSelection.anchorRow, sheetSelection.focusRow);
      const c1 = Math.min(sheetSelection.anchorCol, sheetSelection.focusCol);
      const c2 = Math.max(sheetSelection.anchorCol, sheetSelection.focusCol);
      updateSpreadsheetData((prev) => {
        const nextCells = { ...prev.cells };
        for (let r = r1; r <= r2; r++) {
          for (let c = c1; c <= c2; c++) {
            const k = cellKey(r, c);
            const cur = nextCells[k] || { raw: '' };
            nextCells[k] = {
              ...cur,
              style: { ...(cur.style || {}), ...patch },
            };
          }
        }
        return { ...prev, cells: nextCells };
      });
    },
    [sheetSelection, updateSpreadsheetData]
  );

  const handleSheetFormula = useCallback(
    (fn: 'SUM' | 'AVERAGE' | 'COUNT' | 'MIN' | 'MAX') => {
      const { anchorRow, anchorCol, focusRow, focusCol } = sheetSelection;
      const colLet = colIndexToLetters(anchorCol);
      const targetRange =
        anchorRow !== focusRow || anchorCol !== focusCol
          ? `${formatA1Ref(Math.min(anchorRow, focusRow), Math.min(anchorCol, focusCol))}:${formatA1Ref(Math.max(anchorRow, focusRow), Math.max(anchorCol, focusCol))}`
          : anchorRow > 0
          ? `${colLet}1:${colLet}${anchorRow}`
          : `${colLet}2:${colLet}10`;
      const targetRow = anchorRow !== focusRow ? Math.max(anchorRow, focusRow) + 1 : anchorRow;
      updateSpreadsheetData((prev) => ({
        ...prev,
        cells: {
          ...prev.cells,
          [cellKey(targetRow, anchorCol)]: {
            ...(prev.cells[cellKey(targetRow, anchorCol)] || {}),
            raw: `=${fn}(${targetRange})`,
          },
        },
      }));
      setSheetSelection({
        anchorRow: targetRow,
        anchorCol,
        focusRow: targetRow,
        focusCol: anchorCol,
      });
      notify(`Inserted =${fn}(${targetRange})`);
    },
    [sheetSelection, updateSpreadsheetData, notify]
  );

  const handleSheetSort = useCallback(
    (dir: 'asc' | 'desc') => {
      const sortCol = sheetSelection.anchorCol;
      updateSpreadsheetData((prev) => {
        let maxR = -1;
        for (const [k, cell] of Object.entries(prev.cells)) {
          if (!cell.raw.trim()) continue;
          const r = Number(k.split(':')[0]);
          if (r > maxR) maxR = r;
        }
        if (maxR <= 0) return prev;
        const startRow = prev.frozenRows === 1 ? 1 : 0;
        const rowIndices = Array.from({ length: maxR - startRow + 1 }, (_, i) => startRow + i);
        rowIndices.sort((ra, rb) => {
          const va = evaluateCellDisplay(prev, ra, sortCol);
          const vb = evaluateCellDisplay(prev, rb, sortCol);
          if (!va && vb) return 1;
          if (va && !vb) return -1;
          const na = Number(va.replace(/[^0-9.-]/g, ''));
          const nb = Number(vb.replace(/[^0-9.-]/g, ''));
          const cmp =
            va !== '' && vb !== '' && Number.isFinite(na) && Number.isFinite(nb)
              ? na - nb
              : va.localeCompare(vb, undefined, { numeric: true });
          return dir === 'asc' ? cmp : -cmp;
        });

        const nextCells: typeof prev.cells = {};
        for (const [k, v] of Object.entries(prev.cells)) {
          const r = Number(k.split(':')[0]);
          if (r < startRow || r > maxR) nextCells[k] = v;
        }
        rowIndices.forEach((origRow, i) => {
          const destRow = startRow + i;
          for (let c = 0; c < prev.colCount; c++) {
            const cell = prev.cells[cellKey(origRow, c)];
            if (cell) nextCells[cellKey(destRow, c)] = cell;
          }
        });
        return { ...prev, cells: nextCells };
      });
      notify(`Sorted column ${colIndexToLetters(sortCol)} (${dir === 'asc' ? 'A→Z' : 'Z→A'})`);
    },
    [sheetSelection.anchorCol, updateSpreadsheetData, notify]
  );

  const handleSheetMergeCells = useCallback(
    (unmerge = false) => {
      const r1 = Math.min(sheetSelection.anchorRow, sheetSelection.focusRow);
      const r2 = Math.max(sheetSelection.anchorRow, sheetSelection.focusRow);
      const c1 = Math.min(sheetSelection.anchorCol, sheetSelection.focusCol);
      const c2 = Math.max(sheetSelection.anchorCol, sheetSelection.focusCol);
      updateSpreadsheetData((prev) => {
        const existing = prev.merges || [];
        const filtered = existing.filter(
          (m) => m.r2 < r1 || m.r1 > r2 || m.c2 < c1 || m.c1 > c2
        );
        if (unmerge || (r1 === r2 && c1 === c2)) {
          return { ...prev, merges: filtered };
        }
        return {
          ...prev,
          merges: [...filtered, { r1, c1, r2, c2 }],
        };
      });
      notify(unmerge ? 'Sel dipisahkan' : 'Sel digabungkan');
    },
    [sheetSelection, updateSpreadsheetData, notify]
  );

  const handleToggleSheetFormatPainter = useCallback(() => {
    if (mode !== 'editing') return;
    if (copiedSheetStyle) {
      setCopiedSheetStyle(null);
      return;
    }
    const anchor =
      activeSpreadsheetData.cells[cellKey(sheetSelection.anchorRow, sheetSelection.anchorCol)];
    setCopiedSheetStyle({ ...(anchor?.style || {}) });
    notify('Format sel disalin — klik sel tujuan untuk menerapkan');
  }, [mode, copiedSheetStyle, activeSpreadsheetData.cells, sheetSelection, notify]);

  const handleSheetSelectionChange = useCallback(
    (sel: SheetSelection) => {
      setSheetSelection(sel);
      if (copiedSheetStyle && mode === 'editing') {
        const r1 = Math.min(sel.anchorRow, sel.focusRow);
        const r2 = Math.max(sel.anchorRow, sel.focusRow);
        const c1 = Math.min(sel.anchorCol, sel.focusCol);
        const c2 = Math.max(sel.anchorCol, sel.focusCol);
        updateSpreadsheetData((prev) => {
          const nextCells = { ...prev.cells };
          for (let r = r1; r <= r2; r++) {
            for (let c = c1; c <= c2; c++) {
              const k = cellKey(r, c);
              nextCells[k] = {
                raw: nextCells[k]?.raw || '',
                style: { ...copiedSheetStyle },
              };
            }
          }
          return { ...prev, cells: nextCells };
        });
        setCopiedSheetStyle(null);
        notify('Format sel diterapkan');
      }
    },
    [copiedSheetStyle, mode, updateSpreadsheetData, notify]
  );

  const handleSheetBorders = useCallback(
    (
      preset: BorderPresetMode,
      color: string,
      lineStyle: 'solid' | 'dashed' | 'dotted',
      width: number
    ) => {
      const r1 = Math.min(sheetSelection.anchorRow, sheetSelection.focusRow);
      const r2 = Math.max(sheetSelection.anchorRow, sheetSelection.focusRow);
      const c1 = Math.min(sheetSelection.anchorCol, sheetSelection.focusCol);
      const c2 = Math.max(sheetSelection.anchorCol, sheetSelection.focusCol);
      updateSpreadsheetData((prev) => {
        const nextCells = { ...prev.cells };
        for (let r = r1; r <= r2; r++) {
          for (let c = c1; c <= c2; c++) {
            const k = cellKey(r, c);
            const cur = nextCells[k] || { raw: '' };
            if (preset === 'clear') {
              const { borders: _b, border: _legacy, ...restStyle } = cur.style || {};
              nextCells[k] = { ...cur, style: restStyle };
              continue;
            }
            const prevB = cur.style?.borders || {};
            const nextB: NonNullable<SpreadsheetCellStyle['borders']> = {
              ...prevB,
              color,
              style: lineStyle,
              width,
            };
            if (preset === 'all') {
              nextB.top = true;
              nextB.right = true;
              nextB.bottom = true;
              nextB.left = true;
            } else if (preset === 'outer') {
              if (r === r1) nextB.top = true;
              if (r === r2) nextB.bottom = true;
              if (c === c1) nextB.left = true;
              if (c === c2) nextB.right = true;
            } else if (preset === 'inner') {
              if (r > r1) nextB.top = true;
              if (r < r2) nextB.bottom = true;
              if (c > c1) nextB.left = true;
              if (c < c2) nextB.right = true;
            } else if (preset === 'horizontal') {
              if (r > r1 || r1 === r2) nextB.top = true;
              if (r < r2 || r1 === r2) nextB.bottom = true;
            } else if (preset === 'vertical') {
              if (c > c1 || c1 === c2) nextB.left = true;
              if (c < c2 || c1 === c2) nextB.right = true;
            } else if (preset === 'left') {
              if (c === c1) nextB.left = true;
            } else if (preset === 'top') {
              if (r === r1) nextB.top = true;
            } else if (preset === 'right') {
              if (c === c2) nextB.right = true;
            } else if (preset === 'bottom') {
              if (r === r2) nextB.bottom = true;
            }
            nextCells[k] = {
              ...cur,
              style: { ...(cur.style || {}), border: true, borders: nextB },
            };
          }
        }
        return { ...prev, cells: nextCells };
      });
    },
    [sheetSelection, updateSpreadsheetData]
  );

  const commitCurrentSlideAndGetDeck = useCallback((): JSONContent[][] => {
    const doc = activeDocRef.current;
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    if (!editor || doc.docKind !== 'presentation') {
      return splitSlidesFromJson(doc.content);
    }
    const rawJson = editor.getJSON();
    const curIdx = activeSlideIndexRef.current;
    const fullJson = composeFullDocJson(doc, rawJson, curIdx);
    updateActiveDoc((d) => ({ ...d, content: fullJson }));
    return splitSlidesFromJson(fullJson);
  }, [editor, composeFullDocJson, updateActiveDoc]);

  const handleSelectSlide = useCallback(
    (slideIdx: number) => {
      const doc = activeDocRef.current;
      const slides =
        editor && mode === 'editing' && doc.docKind === 'presentation'
          ? commitCurrentSlideAndGetDeck()
          : splitSlidesFromJson(doc.content);
      const clamped = Math.max(0, Math.min(slides.length - 1, slideIdx));
      activeSlideIndexRef.current = clamped;
      setActiveSlideIndex(clamped);
      if (doc.docKind === 'presentation') {
        loadActiveSlideIntoEditor(slides[clamped]);
        if (scrollContainerRef.current) {
          scrollContainerRef.current.scrollTop = 0;
        }
      }
    },
    [editor, mode, commitCurrentSlideAndGetDeck, loadActiveSlideIntoEditor]
  );

  const handleAddSlide = useCallback(() => {
    if (!editor || mode !== 'editing' || activeDocRef.current.docKind !== 'presentation') return;
    const slides = commitCurrentSlideAndGetDeck();
    const curIdx = Math.max(0, Math.min(slides.length - 1, activeSlideIndexRef.current));
    const insertIdx = curIdx + 1;
    const newSlideNodes: JSONContent[] = [
      {
        type: 'heading',
        attrs: { level: 1 },
        content: [{ type: 'text', text: `Slide ${insertIdx + 1}` }],
      },
      {
        type: 'paragraph',
        content: [{ type: 'text', text: 'Klik untuk menulis materi slide...' }],
      },
    ];
    const nextSlides = [...slides.slice(0, insertIdx), newSlideNodes, ...slides.slice(insertIdx)];
    const fullDeck = joinSlidesToJson(nextSlides);
    updateActiveDoc((d) => {
      const meta = d.presentationMeta || {};
      const nextNames = meta.slideNames
        ? [...meta.slideNames.slice(0, insertIdx), '', ...meta.slideNames.slice(insertIdx)]
        : undefined;
      const fallbackDecor: SlideDecorTheme = meta.decorTheme || 'none';
      const nextDecors = meta.slideDecorThemes
        ? [
            ...meta.slideDecorThemes.slice(0, insertIdx),
            fallbackDecor,
            ...meta.slideDecorThemes.slice(insertIdx),
          ]
        : undefined;
      const fallbackTrans: SlideTransitionEffect = meta.transition || 'fade';
      const nextTransitions = meta.slideTransitions
        ? [
            ...meta.slideTransitions.slice(0, insertIdx),
            fallbackTrans,
            ...meta.slideTransitions.slice(insertIdx),
          ]
        : undefined;
      const nextSubtitles = meta.slideSubtitles
        ? [...meta.slideSubtitles.slice(0, insertIdx), [], ...meta.slideSubtitles.slice(insertIdx)]
        : undefined;
      return {
        ...d,
        content: fullDeck,
        presentationMeta: {
          ...meta,
          ...(nextNames ? { slideNames: nextNames } : {}),
          ...(nextDecors ? { slideDecorThemes: nextDecors } : {}),
          ...(nextTransitions ? { slideTransitions: nextTransitions } : {}),
          ...(nextSubtitles ? { slideSubtitles: nextSubtitles } : {}),
        },
      };
    });
    activeSlideIndexRef.current = insertIdx;
    setActiveSlideIndex(insertIdx);
    loadActiveSlideIntoEditor(newSlideNodes);
    notify(`Slide ${insertIdx + 1} ditambahkan`);
  }, [editor, mode, commitCurrentSlideAndGetDeck, updateActiveDoc, loadActiveSlideIntoEditor, notify]);

  handleAddSlideRef.current = handleAddSlide;

  const handlePptAddSlide = handleAddSlide;

  const handlePptDuplicateSlide = useCallback(() => {
    if (!editor || mode !== 'editing' || activeDocRef.current.docKind !== 'presentation') return;
    const slides = commitCurrentSlideAndGetDeck();
    const curIdx = Math.max(0, Math.min(slides.length - 1, activeSlideIndexRef.current));
    const clonedNodes = structuredClone(stripPageBreaksFromNodes(slides[curIdx]));
    const insertIdx = curIdx + 1;
    const nextSlides = [...slides.slice(0, insertIdx), clonedNodes, ...slides.slice(insertIdx)];
    const fullDeck = joinSlidesToJson(nextSlides);
    updateActiveDoc((d) => {
      const meta = d.presentationMeta || {};
      const nextNames = meta.slideNames
        ? [
            ...meta.slideNames.slice(0, insertIdx),
            meta.slideNames[curIdx] || '',
            ...meta.slideNames.slice(insertIdx),
          ]
        : undefined;
      const nextDecors = meta.slideDecorThemes
        ? [
            ...meta.slideDecorThemes.slice(0, insertIdx),
            meta.slideDecorThemes[curIdx] || meta.decorTheme || 'none',
            ...meta.slideDecorThemes.slice(insertIdx),
          ]
        : undefined;
      const nextTransitions = meta.slideTransitions
        ? [
            ...meta.slideTransitions.slice(0, insertIdx),
            meta.slideTransitions[curIdx] || meta.transition || 'fade',
            ...meta.slideTransitions.slice(insertIdx),
          ]
        : undefined;
      const nextSubtitles = meta.slideSubtitles
        ? [
            ...meta.slideSubtitles.slice(0, insertIdx),
            structuredClone(meta.slideSubtitles[curIdx] || []),
            ...meta.slideSubtitles.slice(insertIdx),
          ]
        : undefined;
      return {
        ...d,
        content: fullDeck,
        presentationMeta: {
          ...meta,
          ...(nextNames ? { slideNames: nextNames } : {}),
          ...(nextDecors ? { slideDecorThemes: nextDecors } : {}),
          ...(nextTransitions ? { slideTransitions: nextTransitions } : {}),
          ...(nextSubtitles ? { slideSubtitles: nextSubtitles } : {}),
        },
      };
    });
    activeSlideIndexRef.current = insertIdx;
    setActiveSlideIndex(insertIdx);
    loadActiveSlideIntoEditor(clonedNodes);
    notify(`Slide ${curIdx + 1} diduplikasi`);
  }, [editor, mode, commitCurrentSlideAndGetDeck, updateActiveDoc, loadActiveSlideIntoEditor, notify]);

  const handleMoveSlide = useCallback(
    (fromIdx: number, toIdx: number) => {
      if (mode !== 'editing' || activeDocRef.current.docKind !== 'presentation') return;
      const slides = commitCurrentSlideAndGetDeck();
      if (
        fromIdx < 0 ||
        toIdx < 0 ||
        fromIdx >= slides.length ||
        toIdx >= slides.length ||
        fromIdx === toIdx
      ) {
        return;
      }
      const reordered = [...slides];
      const [moved] = reordered.splice(fromIdx, 1);
      reordered.splice(toIdx, 0, moved);

      const cur = activeSlideIndexRef.current;
      let nextActive = cur;
      if (cur === fromIdx) {
        nextActive = toIdx;
      } else if (fromIdx < cur && toIdx >= cur) {
        nextActive = cur - 1;
      } else if (fromIdx > cur && toIdx <= cur) {
        nextActive = cur + 1;
      }

      const fullDeck = joinSlidesToJson(reordered);
      const reorderSlot = <T,>(arr: T[] | undefined, fallback: T): T[] | undefined => {
        if (!arr) return undefined;
        const padded = Array.from({ length: slides.length }, (_, i) => arr[i] ?? fallback);
        const [picked] = padded.splice(fromIdx, 1);
        padded.splice(toIdx, 0, picked);
        return padded;
      };
      updateActiveDoc((d) => {
        const meta = d.presentationMeta || {};
        const nextNames = reorderSlot(meta.slideNames, '');
        const nextDecors = reorderSlot(meta.slideDecorThemes, meta.decorTheme || 'none');
        const nextTransitions = reorderSlot(meta.slideTransitions, meta.transition || 'fade');
        const nextSubtitles = reorderSlot(meta.slideSubtitles, []);
        return {
          ...d,
          content: fullDeck,
          presentationMeta: {
            ...meta,
            ...(nextNames ? { slideNames: nextNames } : {}),
            ...(nextDecors ? { slideDecorThemes: nextDecors } : {}),
            ...(nextTransitions ? { slideTransitions: nextTransitions } : {}),
            ...(nextSubtitles ? { slideSubtitles: nextSubtitles } : {}),
          },
        };
      });
      activeSlideIndexRef.current = nextActive;
      setActiveSlideIndex(nextActive);
      loadActiveSlideIntoEditor(reordered[nextActive]);
      notify(`Slide digeser ke posisi ${toIdx + 1}`);
    },
    [mode, commitCurrentSlideAndGetDeck, updateActiveDoc, loadActiveSlideIntoEditor, notify]
  );

  const handleDeleteSlide = useCallback(
    (targetIdx: number) => {
      if (mode !== 'editing' || activeDocRef.current.docKind !== 'presentation') return;
      const slides = commitCurrentSlideAndGetDeck();
      if (targetIdx < 0 || targetIdx >= slides.length) return;

      if (slides.length <= 1) {
        const blankSlide: JSONContent[] = [
          { type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: 'Slide' }] },
          { type: 'paragraph', content: [{ type: 'text', text: 'Klik untuk menulis materi slide...' }] },
        ];
        const fullDeck = joinSlidesToJson([blankSlide]);
        const prevSetup = activeDocRef.current.pageSetup;
        const nextSetup: PageSetup = { ...prevSetup, pageColor: '#FFFFFF' };
        recordPageSetupHistory(prevSetup, nextSetup);
        updateActiveDoc((d) => ({
          ...d,
          content: fullDeck,
          pageSetup: nextSetup,
          presentationMeta: {
            ...(d.presentationMeta || {}),
            decorTheme: 'none',
            slideNames: undefined,
            slideDecorThemes: undefined,
            slideTransitions: undefined,
            slideSubtitles: undefined,
          },
        }));
        activeSlideIndexRef.current = 0;
        setActiveSlideIndex(0);
        loadActiveSlideIntoEditor(blankSlide);
        notify('Slide dihapus — kembali ke tampilan polos');
        return;
      }

      const remaining = slides.filter((_, idx) => idx !== targetIdx);
      const cur = activeSlideIndexRef.current;
      const nextActive = targetIdx < cur ? cur - 1 : Math.min(cur, remaining.length - 1);
      const fullDeck = joinSlidesToJson(remaining);
      updateActiveDoc((d) => {
        const meta = d.presentationMeta || {};
        const removeSlot = <T,>(arr: T[] | undefined, fallback: T): T[] | undefined =>
          arr
            ? Array.from({ length: slides.length }, (_, i) => arr[i] ?? fallback).filter(
                (_, i) => i !== targetIdx
              )
            : undefined;
        const nextNames = removeSlot(meta.slideNames, '');
        const nextDecors = removeSlot(meta.slideDecorThemes, meta.decorTheme || 'none');
        const nextTransitions = removeSlot(meta.slideTransitions, meta.transition || 'fade');
        const nextSubtitles = removeSlot(meta.slideSubtitles, []);
        return {
          ...d,
          content: fullDeck,
          presentationMeta: {
            ...meta,
            ...(nextNames ? { slideNames: nextNames } : {}),
            ...(nextDecors ? { slideDecorThemes: nextDecors } : {}),
            ...(nextTransitions ? { slideTransitions: nextTransitions } : {}),
            ...(nextSubtitles ? { slideSubtitles: nextSubtitles } : {}),
          },
        };
      });
      activeSlideIndexRef.current = nextActive;
      setActiveSlideIndex(nextActive);
      loadActiveSlideIntoEditor(remaining[nextActive]);
      notify(`Slide ${targetIdx + 1} dihapus`);
    },
    [mode, commitCurrentSlideAndGetDeck, recordPageSetupHistory, updateActiveDoc, loadActiveSlideIntoEditor, notify]
  );

  const handleResetAllSlides = useCallback(() => {
    if (mode !== 'editing' || activeDocRef.current.docKind !== 'presentation') return;
    const blankSlide: JSONContent[] = [
      { type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: 'Slide' }] },
      { type: 'paragraph', content: [{ type: 'text', text: 'Klik untuk menulis materi slide...' }] },
    ];
    const fullDeck = joinSlidesToJson([blankSlide]);
    const prevSetup = activeDocRef.current.pageSetup;
    const nextSetup: PageSetup = { ...prevSetup, pageColor: '#FFFFFF' };
    recordPageSetupHistory(prevSetup, nextSetup);
    updateActiveDoc((d) => ({
      ...d,
      content: fullDeck,
      pageSetup: nextSetup,
      presentationMeta: {
        ...(d.presentationMeta || {}),
        decorTheme: 'none',
        slideNames: undefined,
        slideDecorThemes: undefined,
        slideTransitions: undefined,
        slideSubtitles: undefined,
      },
    }));
    activeSlideIndexRef.current = 0;
    setActiveSlideIndex(0);
    loadActiveSlideIntoEditor(blankSlide);
    notify('Semua slide dihapus — kembali ke tampilan polos');
  }, [mode, recordPageSetupHistory, updateActiveDoc, loadActiveSlideIntoEditor, notify]);

  const handleRenameSlide = useCallback(
    (targetIdx: number, nextName: string) => {
      if (mode !== 'editing' || activeDocRef.current.docKind !== 'presentation') return;
      updateActiveDoc((d) => {
        const meta = d.presentationMeta || {};
        const total = splitSlidesFromJson(d.content).length;
        const nextNames = Array.from({ length: total }, (_, i) => meta.slideNames?.[i] || '');
        if (targetIdx >= 0 && targetIdx < nextNames.length) {
          nextNames[targetIdx] = nextName;
        }
        return {
          ...d,
          presentationMeta: {
            ...meta,
            slideNames: nextNames,
          },
        };
      });
    },
    [mode, updateActiveDoc]
  );

  const handleChangeSlideTransition = useCallback(
    (targetIdx: number, effect: SlideTransitionEffect) => {
      if (mode !== 'editing' || activeDocRef.current.docKind !== 'presentation') return;
      updateActiveDoc((d) => {
        const meta = d.presentationMeta || {};
        const total = splitSlidesFromJson(d.content).length;
        const fallbackTrans: SlideTransitionEffect = meta.transition || 'fade';
        const nextTransitions = Array.from(
          { length: total },
          (_, i) => meta.slideTransitions?.[i] || fallbackTrans
        );
        if (targetIdx >= 0 && targetIdx < nextTransitions.length) {
          nextTransitions[targetIdx] = effect;
        }
        return {
          ...d,
          presentationMeta: {
            ...meta,
            transition: targetIdx === activeSlideIndexRef.current ? effect : meta.transition,
            slideTransitions: nextTransitions,
          },
        };
      });
      notify(`Transisi Slide ${targetIdx + 1} diperbarui`);
    },
    [mode, updateActiveDoc, notify]
  );

  const handleUpdateSlideSubtitles = useCallback(
    (targetIdx: number, cues: SlideSubtitleCue[]) => {
      if (activeDocRef.current.docKind !== 'presentation') return;
      updateActiveDoc((d) => {
        const meta = d.presentationMeta || {};
        const total = splitSlidesFromJson(d.content).length;
        const nextSubtitles: SlideSubtitleCue[][] = Array.from(
          { length: total },
          (_, i) => meta.slideSubtitles?.[i] || []
        );
        if (targetIdx >= 0 && targetIdx < nextSubtitles.length) {
          nextSubtitles[targetIdx] = cues;
        }
        return {
          ...d,
          presentationMeta: {
            ...meta,
            slideSubtitles: nextSubtitles,
          },
        };
      });
    },
    [updateActiveDoc]
  );

  const handlePptApplyLayout = useCallback(
    (layout: 'blank' | 'title' | 'title-bullets' | 'two-card') => {
      if (!editor || mode !== 'editing') return;
      const layoutNodes: JSONContent[] =
        layout === 'blank'
          ? [{ type: 'paragraph' }]
          : layout === 'title'
            ? [
                { type: 'heading', attrs: { level: 1, textAlign: 'center' }, content: [{ type: 'text', text: 'Judul Presentasi' }] },
                { type: 'paragraph', attrs: { textAlign: 'center' }, content: [{ type: 'text', text: 'Subjudul atau nama pembicara' }] },
              ]
            : layout === 'title-bullets'
              ? [
                  { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Poin Pembahasan' }] },
                  {
                    type: 'bulletList',
                    content: [
                      { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Poin utama pertama' }] }] },
                      { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Poin utama kedua' }] }] },
                    ],
                  },
                ]
              : [
                  { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Sorotan Utama' }] },
                  {
                    type: 'callout',
                    attrs: { variant: 'info' },
                    content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Ringkasan atau metrik penting di sini.' }] }],
                  },
                ];

      if (layout === 'blank') {
        loadActiveSlideIntoEditor(layoutNodes);
        commitCurrentSlideAndGetDeck();
        return;
      }

      const plainTxt = editor.getText().trim();
      const isStarterSlide =
        !plainTxt ||
        /^Slide\s+\d+\s*(Klik untuk menulis materi slide\.\.\.)?$/.test(plainTxt.replace(/\s+/g, ' ').trim());

      if (isStarterSlide) {
        loadActiveSlideIntoEditor(layoutNodes);
      } else {
        editor.chain().focus('end').insertContent(layoutNodes).run();
      }
      commitCurrentSlideAndGetDeck();
    },
    [editor, mode, loadActiveSlideIntoEditor, commitCurrentSlideAndGetDeck]
  );

  const handleApplySlideTemplateDeck = useCallback(
    (tpl: SlideDesignTemplate) => {
      if (!editor || mode !== 'editing' || activeDocRef.current.docKind !== 'presentation') return;
      const clonedSlides = structuredClone(tpl.slides);
      const fullDeck = joinSlidesToJson(clonedSlides);
      const nextPageSetup: PageSetup = {
        ...activeDocRef.current.pageSetup,
        pageColor: tpl.pageColor,
        paperSize: 'custom',
        orientation: 'landscape',
        marginPreset: 'custom',
        margins: { top: 0.5, right: 0.56, bottom: 0.5, left: 0.56 },
        customSize:
          tpl.aspectRatio === '16:9'
            ? { widthIn: 10, heightIn: 5.625, unit: 'in' }
            : { widthIn: 10, heightIn: 7.5, unit: 'in' },
      };
      recordPageSetupHistory(activeDocRef.current.pageSetup, nextPageSetup);
      updateActiveDoc((d) => ({
        ...d,
        content: fullDeck,
        pageSetup: nextPageSetup,
        presentationMeta: {
          ...(d.presentationMeta || {}),
          aspectRatio: tpl.aspectRatio,
          transition: tpl.transition,
          decorTheme: tpl.decorTheme,
          slideDecorThemes: undefined,
          slideTransitions: undefined,
          slideNames: undefined,
          slideSubtitles: undefined,
        },
      }));
      activeSlideIndexRef.current = 0;
      setActiveSlideIndex(0);
      loadActiveSlideIntoEditor(clonedSlides[0] || [{ type: 'paragraph' }]);
      notify(`Template "${tpl.name}" diterapkan (${clonedSlides.length} halaman)`);
    },
    [editor, mode, recordPageSetupHistory, updateActiveDoc, loadActiveSlideIntoEditor, notify]
  );

  const handleQuickInsertSlideElement = useCallback(
    (kind: SlideDraggableElementKind) => {
      if (!editor || mode !== 'editing' || activeDocRef.current.docKind !== 'presentation') return;
      const nodeJson = buildInsertedSlideNodeJson(kind);
      const insertPos = editor.state.doc.content.size;
      const tr = editor.state.tr.insert(insertPos, editor.schema.nodeFromJSON(nodeJson));
      editor.view.dispatch(tr);
      notify(`Elemen "${kind}" ditambahkan — seret untuk pindah atau tarik sudut untuk ubah ukuran`);
    },
    [editor, mode, notify]
  );

  const handleApplySingleSlidePreset = useCallback(
    (tpl: SlideDesignTemplate, templateSlideIdx: number) => {
      if (!editor || mode !== 'editing' || activeDocRef.current.docKind !== 'presentation') return;
      const slides = commitCurrentSlideAndGetDeck();
      const curIdx = Math.max(0, Math.min(slides.length - 1, activeSlideIndexRef.current));
      const safeTplIdx = Math.max(0, Math.min(tpl.slides.length - 1, templateSlideIdx));
      const chosenSlide = structuredClone(tpl.slides[safeTplIdx] || tpl.slides[0]);
      const nextSlides = slides.map((s, idx) => (idx === curIdx ? chosenSlide : s));
      const fullDeck = joinSlidesToJson(nextSlides);
      const nextPageSetup: PageSetup = {
        ...activeDocRef.current.pageSetup,
        pageColor: tpl.pageColor,
      };
      recordPageSetupHistory(activeDocRef.current.pageSetup, nextPageSetup);
      updateActiveDoc((d) => {
        const meta = d.presentationMeta || {};
        const fallbackDecor = meta.decorTheme || 'none';
        const nextDecors = Array.from(
          { length: slides.length },
          (_, i) => meta.slideDecorThemes?.[i] || fallbackDecor
        );
        nextDecors[curIdx] = tpl.decorTheme;
        return {
          ...d,
          content: fullDeck,
          pageSetup: nextPageSetup,
          presentationMeta: {
            ...meta,
            slideDecorThemes: nextDecors,
          },
        };
      });
      loadActiveSlideIntoEditor(chosenSlide);
      notify(`Desain "${tpl.name}" diterapkan ke Slide ${curIdx + 1}`);
    },
    [editor, mode, commitCurrentSlideAndGetDeck, recordPageSetupHistory, updateActiveDoc, loadActiveSlideIntoEditor, notify]
  );

  const handleTransformCase = useCallback(
    (caseMode: 'upper' | 'lower' | 'title') => {
      if (!editor || mode !== 'editing') return;
      const { from, to } = editor.state.selection;
      if (to <= from) {
        notify('Select text first to change case');
        return;
      }
      const raw = editor.state.doc.textBetween(from, to, ' ');
      const transformed =
        caseMode === 'upper'
          ? raw.toUpperCase()
          : caseMode === 'lower'
          ? raw.toLowerCase()
          : raw.replace(/\b\w/g, (c) => c.toUpperCase());
      editor.chain().focus().insertContentAt({ from, to }, transformed).run();
    },
    [editor, mode, notify]
  );

  const handleToggleVoiceTyping = useCallback(() => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec || !editor || mode !== 'editing') {
      notify('Voice Typing membutuhkan browser Chromium dengan izin mikrofon');
      return;
    }
    try {
      const rec = new SpeechRec();
      rec.lang = 'id-ID';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      notify('Mendengarkan suara… ucapkan kalimat lalu jeda');
      rec.onresult = (evt: any) => {
        const transcript = evt.results?.[0]?.[0]?.transcript;
        if (transcript) editor.chain().focus().insertContent(`${transcript} `).run();
      };
      rec.onerror = () => notify('Dikte suara dibatalkan / tidak tersedia');
      rec.start();
    } catch {
      notify('Dikte suara tidak tersedia di sesi ini');
    }
  }, [editor, mode, notify]);

  const headerActions: HeaderActionHandlers = {
    onNewBlank: () => setNewBlankChooserOpen(true),
    onOpenTemplates: () => setTemplatesOpen(true),
    onOpenWelcomeTab: () => activateTab(WELCOME_TAB_ID),
    onCloseActiveTab: () => handleCloseTab(activeTabId),
    onImportFile: () => fileInputRef.current?.click(),
    onMakeCopy: () => {
      if (!canDownload || isWelcomeActive) return;
      if (sharedDoc) {
        const cloned = duplicateDocumentRecord(getLiveDocForExport());
        setSharedDoc(null);
        setSharedAccessLock(null);
        setRestrictedAccess(false);
        if (window.location.hash) window.location.hash = '';
        setDocuments((prev) => {
          const next = [cloned, ...prev];
          saveDocuments(next);
          return next;
        });
        setMode('editing');
        activateTab(cloned.id);
        notify('Saved editable copy to Workspace');
      } else {
        handleDuplicateDoc(activeDoc.id);
      }
    },
    onSaveSnapshot: () => {
      if (!editor || mode !== 'editing' || isWelcomeActive) return;
      const json = composeFullDocJson(activeDoc, editor.getJSON(), activeSlideIndexRef.current);
      const snap = createVersionSnapshot({ ...activeDoc, content: json }, 'Manual checkpoint');
      updateActiveDoc((d) => ({
        ...d,
        content: json,
        versions: [snap, ...d.versions].slice(0, 40),
      }));
      notify('Saved version snapshot');
    },
    onMoveToTrash: () => !isWelcomeActive && handleTrashDoc(activeDoc.id),
    onDownloadDocx: handleDownloadDocx,
    onDownloadPptx: handleDownloadPptx,
    onDownloadCsv: handleDownloadCsv,
    onDownloadPdf: handleDownloadPdf,
    onDownloadMarkdown: () => {
      exportAsMarkdown(getLiveDocForExport());
      notify('Downloaded .md');
    },
    onDownloadHtml: () => {
      if (!editor) return;
      exportAsHtml(getLiveDocForExport(), editor.getHTML());
      notify('Downloaded .html');
    },
    onDownloadText: () => {
      exportAsPlainText(getLiveDocForExport());
      notify('Downloaded .txt');
    },
    onDownloadJson: () => {
      exportAsJson(getLiveDocForExport());
      notify('Downloaded .json backup');
    },
    onOpenPageSetup: () => mode === 'editing' && !isWelcomeActive && setPageSetupOpen(true),
    onOpenHeaderFooter: () => mode === 'editing' && !isWelcomeActive && setHeaderFooterOpen(true),
    onPrint: () => canDownload && !isWelcomeActive && window.print(),
    onOpenFindReplace: (withReplace) => {
      if (isWelcomeActive) return;
      setFindWithReplace(withReplace && mode === 'editing');
      setFindOpen(true);
    },
    onOpenCommandPalette: (prefix = '') => openCommandPaletteWith(prefix),
    onPastePlainText: async () => {
      if (!editor || mode !== 'editing' || isWelcomeActive) return;
      try {
        const text = await navigator.clipboard.readText();
        if (text) editor.chain().focus().insertContent(text).run();
      } catch {
        notify('Clipboard read permission blocked — use Ctrl+Shift+V');
      }
    },
    onCopyRichText: async () => {
      if (!editor || !canDownload || isWelcomeActive) return;
      const ok = await copyRichToClipboard(editor);
      notify(ok ? 'Copied formatted document to clipboard' : 'Copy failed');
    },
    onTogglePageless: () => {
      if (mode !== 'editing' || isWelcomeActive) return;
      updateActiveDoc((d) => ({
        ...d,
        pageSetup: { ...d.pageSetup, pageless: !d.pageSetup.pageless },
      }));
    },
    onToggleRuler: () => setShowRuler((v) => !v),
    onToggleOutline: () => setLeftSidebarOpen((v) => !v),
    onToggleFocusMode: () => setFocusMode((v) => !v),
    onToggleBottomPanel: () => setBottomPanelOpen((v) => !v),
    onToggleRightPanel: (tab = 'inspector') => handleToggleRightPanel(tab),
    onToggleDarkPaper: () => setDarkPaper((v) => !v),
    onSetZoom: (z) => setZoom(z),
    onOpenImageDialog: () => mode === 'editing' && !isWelcomeActive && setImageDialogOpen(true),
    onOpenLinkDialog: () => mode === 'editing' && !isWelcomeActive && setLinkDialogOpen(true),
    onOpenTableDialog: () => mode === 'editing' && !isWelcomeActive && setTableDialogOpen(true),
    onInsertTable: (rows, cols, withHeaderRow = true) =>
      mode === 'editing' &&
      !isWelcomeActive &&
      editor?.chain().focus().insertTable({ rows, cols, withHeaderRow }).run(),
    onInsertDateChip: () => {
      if (mode !== 'editing' || isWelcomeActive) return;
      const today = new Date().toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
      editor?.chain().focus().insertContent(today).run();
    },
    onInsertToc: () => {
      if (!editor || mode !== 'editing' || isWelcomeActive) return;
      const headings = extractOutlineFromEditor(editor);
      if (headings.length === 0) {
        notify('Add headings (H1–H4) first to generate a Table of Contents');
        return;
      }
      const listItems = headings.map((h) => ({
        type: 'listItem',
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: `${'  '.repeat(Math.max(0, h.level - 1))}${h.text}`,
              },
            ],
          },
        ],
      }));
      editor
        .chain()
        .focus()
        .insertContent([
          {
            type: 'heading',
            attrs: { level: 3 },
            content: [{ type: 'text', text: 'Table of Contents' }],
          },
          { type: 'bulletList', content: listItems },
        ])
        .run();
      notify('Inserted Table of Contents');
    },
    onInsertCallout: (variant) =>
      mode === 'editing' && !isWelcomeActive && editor?.chain().focus().toggleCallout(variant).run(),
    onOpenSpecialChars: () => mode === 'editing' && !isWelcomeActive && setSpecialCharsOpen(true),
    onOpenWordCount: () => setWordCountOpen(true),
    onToggleSpellcheck: () => setSpellcheck((v) => !v),
    onOpenShortcuts: () => setShortcutsOpen(true),
    onAddCommentFromSelection: handleStartComment,
    onUndo: handleUndo,
    onRedo: handleRedo,
    canUndo: Boolean(
      (editor?.can().undo() || undoStackRef.current.length > 0) &&
        (editorTick >= 0 || historyTick >= 0)
    ),
    canRedo: Boolean(
      (editor?.can().redo() || redoStackRef.current.length > 0) &&
        (editorTick >= 0 || historyTick >= 0)
    ),
    onActivateHeaderFooter: (pos) => {
      if (mode !== 'editing' || isWelcomeActive) return;
      setActiveBandEdit({ pos, pageNum: 1 });
      setBandOptionsOpen(false);
    },
    onChangeColumns: (cols) => {
      if (mode !== 'editing' || isWelcomeActive) return;
      updateActiveDoc((d) => ({
        ...d,
        pageSetup: { ...d.pageSetup, columns: cols },
      }));
    },
    onTransformCase: handleTransformCase,
    onToggleVoiceTyping: handleToggleVoiceTyping,
    onSheetStyle: (patch) => handleSheetStyle(patch as Partial<SpreadsheetCellStyle>),
    onSheetFormula: handleSheetFormula,
    onSheetSort: handleSheetSort,
    onSheetAddRows: (n) =>
      updateSpreadsheetData((prev) => ({ ...prev, rowCount: prev.rowCount + n })),
    onSheetAddCol: () =>
      updateSpreadsheetData((prev) => ({ ...prev, colCount: prev.colCount + 1 })),
    onSheetFreezeRow: () =>
      updateSpreadsheetData((prev) => ({ ...prev, frozenRows: prev.frozenRows === 1 ? 0 : 1 })),
    onSheetClearStyles: () =>
      handleSheetStyle({
        bold: false,
        italic: false,
        underline: false,
        bg: undefined,
        color: undefined,
        numFormat: 'general',
      }),
    onPptAddSlide: handlePptAddSlide,
    onPptDuplicateSlide: handlePptDuplicateSlide,
    onPptApplyLayout: handlePptApplyLayout,
    onPptStartSlideshow: () => setSlideshowOpen(true),
    onPptAspectRatio: (ratio) => {
      if (mode !== 'editing') return;
      updateActiveDoc((d) => ({
        ...d,
        presentationMeta: { ...(d.presentationMeta || {}), aspectRatio: ratio },
        pageSetup: {
          ...d.pageSetup,
          paperSize: 'custom',
          orientation: 'landscape',
          customSize:
            ratio === '16:9'
              ? { widthIn: 10, heightIn: 5.625, unit: 'in' }
              : { widthIn: 10, heightIn: 7.5, unit: 'in' },
        },
      }));
    },
    onPptTransition: (tr) => {
      if (mode !== 'editing') return;
      updateActiveDoc((d) => ({
        ...d,
        presentationMeta: { ...(d.presentationMeta || {}), transition: tr },
      }));
    },
  };

  // Searchable Feature Registry for Command Palette
  const commandItems: CommandItem[] = useMemo(() => {
    const isEdit = mode === 'editing' && !isWelcomeActive;
    const isPpt = activeDoc.docKind === 'presentation';
    const isSheet = activeDoc.docKind === 'spreadsheet';
    const isDocOrSpec = !isPpt && !isSheet;
    return [
      { id: 'welcome', label: 'Open Welcome Start Page', category: 'View', keywords: 'home start welcome', run: headerActions.onOpenWelcomeTab },
      { id: 'metrics', label: bottomPanelOpen ? 'Sembunyikan Panel Daftar Slide' : 'Tampilkan Panel Daftar Slide', category: 'View', keywords: 'slide daftar ai panel', shortcut: 'Ctrl+J', disabled: isWelcomeActive || !isPpt, run: headerActions.onToggleBottomPanel },
      { id: 'inspector', label: 'Toggle Page & Layout Inspector', category: 'View', keywords: 'inspector page setup margins sidebar', run: () => handleToggleRightPanel('inspector') },
      { id: 'find', label: 'Find / Replace Text', category: 'Edit', keywords: 'search find replace text', shortcut: isEdit ? 'Ctrl+F / Ctrl+H' : 'Ctrl+F', disabled: isWelcomeActive, run: () => headerActions.onOpenFindReplace(isEdit) },
      { id: 'collaborate', label: 'Invite Collaborators & Manage Team Access', category: 'Collaboration', keywords: 'collaborate invite share team member permissions', disabled: Boolean(sharedAccessLock) || isWelcomeActive, run: () => setShareOpen(true) },
      { id: 'dl-docx', label: 'Download Microsoft Word (.docx)', category: 'Download', keywords: 'word export docx', disabled: !canDownload || isWelcomeActive || !isDocOrSpec, run: headerActions.onDownloadDocx },
      { id: 'dl-pptx', label: 'Download PowerPoint Slides (.pptx)', category: 'Download', keywords: 'powerpoint pptx slides export', disabled: !canDownload || isWelcomeActive || !isPpt, run: headerActions.onDownloadPptx },
      { id: 'dl-csv', label: 'Download Spreadsheet CSV (.csv)', category: 'Download', keywords: 'csv excel spreadsheet export', disabled: !canDownload || isWelcomeActive || !isSheet, run: headerActions.onDownloadCsv },
      { id: 'dl-pdf', label: 'Download PDF (.pdf)', category: 'Download', keywords: 'pdf export print', disabled: !canDownload || isWelcomeActive, run: headerActions.onDownloadPdf },
      { id: 'dl-md', label: 'Download Markdown (.md)', category: 'Download', keywords: 'markdown md export', disabled: !canDownload || isWelcomeActive || !isDocOrSpec, run: headerActions.onDownloadMarkdown },
      { id: 'dl-html', label: 'Download Web Page (.html)', category: 'Download', keywords: 'html webpage export', disabled: !canDownload || isWelcomeActive || isPpt, run: headerActions.onDownloadHtml },
      { id: 'dl-txt', label: 'Download Plain Text (.txt)', category: 'Download', keywords: 'txt text export', disabled: !canDownload || isWelcomeActive || !isDocOrSpec, run: headerActions.onDownloadText },
      { id: 'import', label: 'Open / Import Document (.docx, .md, .html, .txt)', category: 'File', keywords: 'upload open import word docx', run: headerActions.onImportFile },
      { id: 'scan-doc', label: 'Scan Dokumen (Alat Scanner)', category: 'File', keywords: 'scan scanner pindai kamera wia foto dokumen', run: () => setScanModalOpen(true) },
      { id: 'zoom-meeting', label: 'Zoom Meeting & Kamera Presentasi', category: 'Collaboration', keywords: 'zoom meeting call video rapat share screen kamera', run: () => { setZoomMinimized(false); setZoomModalOpen(true); } },
      { id: 'spotify-music', label: 'Musik Spotify (Mini-Player)', category: 'Tools', keywords: 'spotify music lagu playlist audio play', run: () => { setSpotifyOpen(true); setSpotifyMinimized(false); } },
      { id: 'new-doc', label: 'New Blank Document', category: 'File', keywords: 'create new document', shortcut: 'Ctrl+Alt+N', run: headerActions.onNewBlank },
      { id: 'kop-builder', label: 'Templates: Buat Kop Surat (Bagian Atas)', category: 'Templates', keywords: 'kop surat letterhead logo upload', run: () => setBuilderModalMode('kop') },
      { id: 'surat-builder', label: 'Templates: Buat Surat', category: 'Templates', keywords: 'surat lengkap full kop tanda tangan', run: () => setBuilderModalMode('surat') },
      { id: 'sig-builder', label: 'Templates: Buat Tanda Tangan (Upload / Coret-coret)', category: 'Templates', keywords: 'tanda tangan signature draw upload', run: () => setBuilderModalMode('signature') },
      { id: 'make-copy', label: 'Make a Copy', category: 'File', keywords: 'duplicate copy', disabled: !canDownload || isWelcomeActive, run: headerActions.onMakeCopy },
      { id: 'print', label: 'Print Document', category: 'File', keywords: 'print pdf', disabled: !canDownload || isWelcomeActive, run: headerActions.onPrint },
      { id: 'page-setup', label: 'Page Setup (Size, Orientation, Margins)', category: 'Layout', keywords: 'a4 letter legal margin landscape portrait pageless', disabled: !isEdit || isSheet, run: headerActions.onOpenPageSetup },
      { id: 'header-footer', label: 'Edit Headers & Footers / Page Numbers', category: 'Layout', keywords: 'header footer page numbers', disabled: !isEdit || isSheet || isPpt, run: headerActions.onOpenHeaderFooter },
      { id: 'pageless', label: activeDoc.pageSetup.pageless ? 'Switch to Paged Print Layout' : 'Switch to Pageless Canvas', category: 'View', keywords: 'pageless print layout', disabled: !isEdit || isSheet || isPpt, run: headerActions.onTogglePageless },
      { id: 'ruler', label: showRuler ? 'Hide Horizontal Ruler' : 'Show Horizontal Ruler', category: 'View', keywords: 'ruler margins', disabled: isSheet || isPpt, run: headerActions.onToggleRuler },
      { id: 'outline', label: leftSidebarOpen ? 'Hide Primary Sidebar' : 'Show Primary Sidebar', category: 'View', keywords: 'outline sidebar explorer toc documents', shortcut: 'Ctrl+Shift+B', run: headerActions.onToggleOutline },
      { id: 'focus', label: focusMode ? 'Exit Zen / Focus Mode' : 'Enter Zen / Focus Mode', category: 'View', keywords: 'fullscreen focus distraction free zen', run: headerActions.onToggleFocusMode },
      { id: 'ide-theme', label: ideTheme === 'dark' ? 'Switch to Light Workbench Theme' : 'Switch to Dark Workbench Theme', category: 'View', keywords: 'theme dark light workbench', run: () => setIdeTheme((t) => (t === 'dark' ? 'light' : 'dark')) },
      { id: 'dark-paper', label: darkPaper ? 'Switch to Daylight Paper' : 'Switch to Night Paper Canvas', category: 'View', keywords: 'paper night dark reading', disabled: isPpt, run: headerActions.onToggleDarkPaper },
      { id: 'comments', label: 'Open Review Comments Pane', category: 'Collaboration', keywords: 'comment review thread', run: () => setRightPanel('comments') },
      { id: 'add-comment', label: 'Add Comment on Selection', category: 'Collaboration', keywords: 'comment note', shortcut: 'Ctrl+Alt+M', disabled: mode === 'viewing' || isWelcomeActive || isSheet, run: handleStartComment },
      { id: 'activity', label: 'Open Edit Activity Panel (Who & When)', category: 'Collaboration', keywords: 'edit log activity author history who edited', run: () => setRightPanel('activity') },
      { id: 'save-snap', label: 'Save Version Snapshot', category: 'File', keywords: 'checkpoint save', shortcut: 'Ctrl+S', disabled: !isEdit, run: headerActions.onSaveSnapshot },
      { id: 'word-count', label: 'Word Count & Document Statistics', category: 'Tools', keywords: 'words characters reading time stats', shortcut: 'Ctrl+Shift+C', disabled: isWelcomeActive || isSheet, run: headerActions.onOpenWordCount },
      { id: 'star', label: activeDoc.starred ? 'Remove Star' : 'Star Document', category: 'File', keywords: 'favorite bookmark star', disabled: Boolean(sharedAccessLock) || isWelcomeActive, run: () => updateActiveDoc((d) => ({ ...d, starred: !d.starred })) },
      { id: 'insert-table', label: 'Insert Table…', category: 'Insert', keywords: 'table grid rows columns', disabled: !isEdit || isSheet, run: headerActions.onOpenTableDialog },
      { id: 'insert-image', label: 'Insert Image', category: 'Insert', keywords: 'image photo picture upload', disabled: !isEdit || isSheet, run: headerActions.onOpenImageDialog },
      { id: 'insert-link', label: 'Insert / Edit Link', category: 'Insert', keywords: 'hyperlink url', shortcut: 'Ctrl+K', disabled: !isEdit || isSheet, run: headerActions.onOpenLinkDialog },
      { id: 'insert-callout', label: 'Insert Callout Box (Info)', category: 'Insert', keywords: 'callout box highlight note', disabled: !isEdit || isSheet, run: () => headerActions.onInsertCallout('info') },
      { id: 'insert-pagebreak', label: isPpt ? 'Slide Baru' : 'Batas halaman', category: 'Insert', keywords: 'page break batas halaman new page slide', shortcut: 'Ctrl+Enter', disabled: !isEdit || isSheet, run: () => (isPpt ? handleAddSlideRef.current() : editor?.chain().focus().setPageBreak('page').run()) },
      { id: 'insert-hr', label: 'Insert Horizontal Divider Line', category: 'Insert', keywords: 'divider line hr', disabled: !isEdit || isSheet, run: () => editor?.chain().focus().setHorizontalRule().run() },
      { id: 'insert-toc', label: 'Insert Table of Contents', category: 'Insert', keywords: 'toc headings outline', disabled: !isEdit || isSheet || isPpt, run: headerActions.onInsertToc },
      { id: 'insert-date', label: 'Insert Today’s Date', category: 'Insert', keywords: 'date today', disabled: !isEdit || isSheet, run: headerActions.onInsertDateChip },
      { id: 'insert-symbols', label: 'Insert Special Characters & Symbols', category: 'Insert', keywords: 'symbol arrow math currency omega', disabled: !isEdit || isSheet, run: headerActions.onOpenSpecialChars },
      { id: 'fmt-bold', label: 'Toggle Bold', category: 'Format', keywords: 'bold strong', shortcut: 'Ctrl+B', disabled: !isEdit || isSheet, run: () => editor?.chain().focus().toggleBold().run() },
      { id: 'fmt-italic', label: 'Toggle Italic', category: 'Format', keywords: 'italic emphasis', shortcut: 'Ctrl+I', disabled: !isEdit || isSheet, run: () => editor?.chain().focus().toggleItalic().run() },
      { id: 'fmt-underline', label: 'Toggle Underline', category: 'Format', keywords: 'underline', shortcut: 'Ctrl+U', disabled: !isEdit || isSheet, run: () => editor?.chain().focus().toggleUnderline().run() },
      { id: 'fmt-h1', label: 'Apply Heading 1', category: 'Format', keywords: 'heading 1 title', disabled: !isEdit || isSheet, run: () => editor?.chain().focus().setHeading({ level: 1 }).run() },
      { id: 'fmt-h2', label: 'Apply Heading 2', category: 'Format', keywords: 'heading 2 subtitle', disabled: !isEdit || isSheet, run: () => editor?.chain().focus().setHeading({ level: 2 }).run() },
      { id: 'fmt-bullet', label: 'Toggle Bulleted List', category: 'Format', keywords: 'bullet list', disabled: !isEdit || isSheet, run: () => editor?.chain().focus().toggleBulletList().run() },
      { id: 'fmt-ordered', label: 'Toggle Numbered List', category: 'Format', keywords: 'numbered ordered list', disabled: !isEdit || isSheet, run: () => editor?.chain().focus().toggleOrderedList().run() },
      { id: 'fmt-task', label: 'Toggle Checklist', category: 'Format', keywords: 'checkbox todo task list', disabled: !isEdit || isSheet, run: () => editor?.chain().focus().toggleTaskList().run() },
      { id: 'fmt-clear', label: 'Clear Formatting', category: 'Format', keywords: 'remove reset clear formatting', shortcut: 'Ctrl+\\', disabled: !isEdit || isSheet, run: () => editor?.chain().focus().unsetAllMarks().clearNodes().run() },
      { id: 'settings', label: 'Preferences: Open Workbench Settings', category: 'Preferences', keywords: 'settings config preferences theme ruler spellcheck', shortcut: 'Ctrl+,', run: () => setSettingsOpen(true) },
      { id: 'profile', label: 'Account: Edit User Profile', category: 'Preferences', keywords: 'profile account author identity name email', run: () => setProfileOpen(true) },
      { id: 'shortcuts', label: 'Keyboard Shortcuts Guide', category: 'Help', keywords: 'keys hotkeys help', shortcut: 'Ctrl+/', run: headerActions.onOpenShortcuts },
    ];
  }, [
    mode,
    isWelcomeActive,
    bottomPanelOpen,
    sharedAccessLock,
    canDownload,
    activeDoc.docKind,
    activeDoc.pageSetup.pageless,
    activeDoc.starred,
    showRuler,
    leftSidebarOpen,
    focusMode,
    ideTheme,
    darkPaper,
    editor,
    handleToggleRightPanel,
  ]);

  // Outline, Active Heading, Diagnostics, Stats & Cursor Context
  const outline = useMemo(() => extractOutlineFromEditor(editor), [editor, editorTick]);

  const activeHeadingId = useMemo(() => {
    if (!editor || outline.length === 0) return null;
    const cursorPos = editor.state.selection.from;
    let current = outline[0]?.id ?? null;
    for (const h of outline) {
      if (h.pos <= cursorPos) current = h.id;
      else break;
    }
    return current;
  }, [editor, editorTick, outline]);

  const { cursorContext, selectionWords } = useMemo(() => {
    if (!editor) return { cursorContext: 'Paragraph', selectionWords: 0 };
    const { from, to } = editor.state.selection;
    let selWords = 0;
    if (to > from) {
      const selText = editor.state.doc.textBetween(from, to, ' ').trim();
      selWords = selText ? selText.split(/\s+/).filter(Boolean).length : 0;
    }
    let ctx = 'Paragraph';
    if (editor.isActive('heading', { level: 1 })) ctx = 'Heading 1';
    else if (editor.isActive('heading', { level: 2 })) ctx = 'Heading 2';
    else if (editor.isActive('heading', { level: 3 })) ctx = 'Heading 3';
    else if (editor.isActive('heading', { level: 4 })) ctx = 'Heading 4';
    else if (editor.isActive('table')) ctx = 'Table';
    else if (editor.isActive('codeBlock')) ctx = 'Code Block';
    else if (editor.isActive('blockquote')) ctx = 'Blockquote';
    else if (editor.isActive('callout')) ctx = 'Callout';
    else if (editor.isActive('taskList')) ctx = 'Checklist';
    else if (editor.isActive('bulletList') || editor.isActive('orderedList')) ctx = 'List';
    return { cursorContext: ctx, selectionWords: selWords };
  }, [editor, editorTick]);

  const liveFullDocContent = useMemo(
    () =>
      editor
        ? composeFullDocJson(activeDoc, editor.getJSON(), activeSlideIndex)
        : activeDoc.content,
    [editor, editorTick, activeDoc, activeSlideIndex, composeFullDocJson]
  );

  const stats = useMemo(
    () => computeDocumentStats(liveFullDocContent, measuredPageCount),
    [liveFullDocContent, measuredPageCount]
  );

  // Restricted Link Access Gate
  if (restrictedAccess) {
    return (
      <div
        data-ide-theme={ideTheme}
        className="flex h-screen items-center justify-center bg-[var(--ide-bg-desk)] p-4 text-[var(--ide-text)]"
      >
        <div className="w-full max-w-md rounded-lg border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] p-6 text-center shadow-2xl">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[var(--ide-bg-sidebar)] text-[var(--ide-text-secondary)]">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="text-base font-semibold text-[var(--ide-text)]">
            This document link is restricted
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--ide-text-secondary)]">
            The owner has not enabled public link access for this link yet. Ask the owner to enable
            “Public link (Anyone with the link)” in Share settings.
          </p>
          <button
            type="button"
            onClick={() => {
              window.location.hash = '';
              setRestrictedAccess(false);
              setSharedDoc(null);
              setSharedAccessLock(null);
              activateTab(WELCOME_TAB_ID);
            }}
            className="mt-5 rounded bg-[var(--ide-accent)] px-5 py-2 text-xs font-semibold text-white hover:bg-[var(--ide-accent-hover)]"
          >
            Open Cakrawala
          </button>
        </div>
      </div>
    );
  }

  // Paper Geometry Calculation (follows chosen Paper Size, Custom Dimensions & Margins)
  const isSpreadsheet = activeDoc.docKind === 'spreadsheet';
  const isPresentation = activeDoc.docKind === 'presentation';
  const oriented = resolveOrientedDimensions(activeDoc.pageSetup);
  const basePaperWidth = oriented.widthPx;
  const basePaperHeight = oriented.heightPx;
  const scale = effectiveScale;
  const paperWidthPx = Math.round(basePaperWidth * scale);
  const paperMinHeightPx = activeDoc.pageSetup.pageless ? 680 : Math.round(basePaperHeight * scale);
  const padTop =
    isPresentation && activeDoc.pageSetup.marginPreset !== 'custom'
      ? Math.round(48 * scale)
      : effectivePadTopPx;
  const padRight = isSpreadsheet
    ? 0
    : isPresentation && activeDoc.pageSetup.marginPreset !== 'custom'
      ? Math.round(54 * scale)
      : Math.round(activeDoc.pageSetup.margins.right * 96 * scale);
  const padBottom =
    isPresentation && activeDoc.pageSetup.marginPreset !== 'custom'
      ? Math.round(48 * scale)
      : effectivePadBottomPx;
  const padLeft = isSpreadsheet
    ? 0
    : isPresentation && activeDoc.pageSetup.marginPreset !== 'custom'
      ? Math.round(54 * scale)
      : Math.round(activeDoc.pageSetup.margins.left * 96 * scale);
  const printWIn = oriented.widthIn;
  const printHIn = oriented.heightIn;
  const activeSlideCount = isPresentation ? splitSlidesFromJson(liveFullDocContent).length : undefined;

  const handleSelectPage = (pageNum: number) => {
    const card = scrollContainerRef.current?.querySelector(
      `.page-sheet-card[data-page-number="${pageNum}"]`
    );
    card?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleOpenGenerateAi = () => {
    if (mode !== 'editing') {
      notify('Aktifkan mode Editing untuk menggunakan Generate AI');
      return;
    }
    const aiTarget: DocumentTemplate = isPresentation
      ? {
          id: 'presentation',
          name: 'Slides AI Generator',
          description: 'Buat rangkaian Slide 1 sampai selesai secara otomatis dengan Groq AI',
          category: 'Work',
          docKind: 'presentation',
          title: activeDoc.title || 'Presentasi Baru',
          content: liveFullDocContent,
          pageSetup: activeDoc.pageSetup,
          headerFooter: activeDoc.headerFooter,
        }
      : {
          id: 'ai-doc-assistant',
          name: activeDoc.title || 'Dokumen AI',
          description: 'Buat atau perbarui isi dokumen terstruktur menggunakan Groq AI',
          category: 'Work',
          docKind: 'document',
          title: activeDoc.title || 'Dokumen Baru',
          content: activeDoc.content,
          pageSetup: activeDoc.pageSetup,
          headerFooter: activeDoc.headerFooter,
        };
    setPendingAiReplaceCurrent(true);
    setPendingAiTemplate(aiTarget);
  };

  const applyNodesToWordTarget = (
    nodes: JSONContent[],
    placement: 'top' | 'cursor' | 'replace',
    actionLabel: string,
    fallbackTitle: string,
    forceNewDoc = false
  ) => {
    const isNodeDocBlank = (content: JSONContent | undefined): boolean => {
      const arr = Array.isArray(content?.content) ? content.content : [];
      if (arr.length === 0) return true;
      if (arr.length > 1) return false;
      const only = arr[0];
      return only?.type === 'paragraph' && (!only.content || only.content.length === 0);
    };

    if (!forceNewDoc && openedWordTargetDoc) {
      if (!sharedAccessLock && mode !== 'editing') {
        setMode('editing');
      }
      const isCurrentlyVisible =
        openedWordTargetDoc.id === activeDoc.id &&
        !isWelcomeActive &&
        !isSpreadsheet &&
        !isPresentation &&
        Boolean(editor);

      if (isCurrentlyVisible && editor) {
        const blankDoc = isNodeDocBlank(editor.getJSON());
        if (placement === 'replace') {
          editor.commands.setContent({ type: 'doc', content: nodes }, { emitUpdate: false });
        } else if (placement === 'top') {
          if (blankDoc) {
            editor.commands.setContent(
              { type: 'doc', content: [...nodes, { type: 'paragraph' }] },
              { emitUpdate: false }
            );
          } else {
            editor.chain().focus('start').insertContentAt(0, nodes).run();
          }
        } else if (blankDoc) {
          editor.commands.setContent({ type: 'doc', content: nodes }, { emitUpdate: false });
        } else {
          editor.chain().focus('end').insertContent(nodes).run();
        }
        const updatedJson = editor.getJSON();
        updateActiveDoc((d) => ({ ...d, content: updatedJson }));
        notify(`${actionLabel} disisipkan ke "${openedWordTargetDoc.title}"`);
        return;
      }

      const existingNodes = Array.isArray(openedWordTargetDoc.content?.content)
        ? openedWordTargetDoc.content.content
        : [];
      const blankTarget = isNodeDocBlank(openedWordTargetDoc.content);
      const mergedContent =
        placement === 'replace' || blankTarget
          ? placement === 'top'
            ? [...nodes, { type: 'paragraph' }]
            : nodes
          : placement === 'top'
            ? [...nodes, ...existingNodes]
            : [...existingNodes, ...nodes];
      const nextContent: JSONContent = { type: 'doc', content: mergedContent };

      if (openedWordTargetDoc.id === activeDoc.id && editor) {
        editor.commands.setContent(nextContent, { emitUpdate: false });
        updateActiveDoc((d) => ({ ...d, content: nextContent }));
      } else {
        const editorName = getLocalUserProfile().name;
        setDocuments((prev) => {
          const next = prev.map((d) =>
            d.id === openedWordTargetDoc.id
              ? {
                  ...d,
                  content: nextContent,
                  lastEditedBy: editorName,
                  updatedAt: new Date().toISOString(),
                }
              : d
          );
          saveDocuments(next);
          return next;
        });
      }
      activateTab(openedWordTargetDoc.id);
      notify(`${actionLabel} disisipkan ke "${openedWordTargetDoc.title}"`);
      return;
    }

    const fallbackContent: JSONContent = {
      type: 'doc',
      content: placement === 'top' ? [...nodes, { type: 'paragraph' }] : nodes,
    };
    createFromTemplate(
      {
        ...BLANK_DOCUMENT_TEMPLATE,
        title: fallbackTitle,
        name: fallbackTitle,
        content: fallbackContent,
      },
      {
        title: fallbackTitle,
        content: fallbackContent,
      }
    );
    notify(`Dokumen "${fallbackTitle}" berhasil dibuat`);
  };

  const canModifyTasks = Boolean(
    !restrictedAccess && activeDoc.share?.generalAccess === 'anyone'
  );

  const commitTaskUpdate = (
    updater: (prev: DocumentTask[]) => DocumentTask[],
    toastMsg?: string
  ) => {
    if (!canModifyTasks) return;
    const nextTasks = updater(activeDoc.tasks || []);
    updateActiveDoc((d) => ({ ...d, tasks: nextTasks }));
    if (sharedDoc) {
      const res = createShareUrl({ ...activeDoc, tasks: nextTasks });
      if (res.portable && window.history.replaceState) {
        window.history.replaceState(null, '', res.url);
      }
    }
    if (toastMsg) notify(toastMsg);
  };

  const updateHeaderFooterText = (
    pos: 'header' | 'footer',
    value: string,
    pageNum = 1
  ) => {
    updateActiveDoc((doc) => {
      const hf = doc.headerFooter;
      const isFirst = Boolean(hf.differentFirstPage && pageNum === 1);
      const hasTrimmed = Boolean(value.trim());
      if (isFirst) {
        return {
          ...doc,
          headerFooter: {
            ...hf,
            ...(pos === 'header'
              ? {
                  firstPageHeaderText: value,
                  firstPageHeaderSlots: { left: '', center: '', right: '' },
                  showHeader: hf.showHeader || hasTrimmed,
                }
              : {
                  firstPageFooterText: value,
                  firstPageFooterSlots: { left: '', center: '', right: '' },
                  showFooter: hf.showFooter || hasTrimmed,
                }),
          },
        };
      }
      return {
        ...doc,
        headerFooter: {
          ...hf,
          ...(pos === 'header'
            ? {
                headerText: value,
                headerSlots: { left: '', center: '', right: '' },
                showHeader: hasTrimmed || Boolean(hf.firstPageHeaderText?.trim()),
              }
            : {
                footerText: value,
                footerSlots: { left: '', center: '', right: '' },
                showFooter: hasTrimmed || Boolean(hf.firstPageFooterText?.trim()),
              }),
        },
      };
    });
  };

  const updateHeaderFooterAlign = (
    pos: 'header' | 'footer',
    align: HeaderFooterAlignment,
    pageNum = 1
  ) => {
    updateActiveDoc((doc) => {
      const hf = doc.headerFooter;
      const isFirst = Boolean(hf.differentFirstPage && pageNum === 1);
      const current = resolveUnifiedBand(hf, pos, pageNum);
      if (isFirst) {
        return {
          ...doc,
          headerFooter: {
            ...hf,
            ...(pos === 'header'
              ? {
                  firstPageHeaderAlign: align,
                  firstPageHeaderText: current.text,
                  firstPageHeaderSlots: { left: '', center: '', right: '' },
                }
              : {
                  firstPageFooterAlign: align,
                  firstPageFooterText: current.text,
                  firstPageFooterSlots: { left: '', center: '', right: '' },
                }),
          },
        };
      }
      return {
        ...doc,
        headerFooter: {
          ...hf,
          ...(pos === 'header'
            ? {
                headerAlign: align,
                headerText: current.text,
                headerSlots: { left: '', center: '', right: '' },
              }
            : {
                footerAlign: align,
                footerText: current.text,
                footerSlots: { left: '', center: '', right: '' },
              }),
        },
      };
    });
  };

  const clearBand = (pos: 'header' | 'footer') => {
    updateActiveDoc((doc) => ({
      ...doc,
      headerFooter: {
        ...doc.headerFooter,
        ...(pos === 'header'
          ? {
              showHeader: false,
              headerText: '',
              firstPageHeaderText: '',
              headerSlots: { left: '', center: '', right: '' },
              firstPageHeaderSlots: { left: '', center: '', right: '' },
              ...(doc.headerFooter.pageNumberPosition === 'header' ? { showPageNumbers: false } : {}),
            }
          : {
              showFooter: false,
              footerText: '',
              firstPageFooterText: '',
              footerSlots: { left: '', center: '', right: '' },
              firstPageFooterSlots: { left: '', center: '', right: '' },
              ...(doc.headerFooter.pageNumberPosition === 'footer' ? { showPageNumbers: false } : {}),
            }),
      },
    }));
    setBandOptionsOpen(false);
    setBandNumMenu(null);
    setActiveBandEdit(null);
  };

  const renderEditableBand = (pos: 'header' | 'footer', pageNum: number) => {
    if (isPresentation || isSpreadsheet) return null;
    const hf = activeDoc.headerFooter;
    const isEditable = mode === 'editing';
    const isFirstPageDiff = Boolean(hf.differentFirstPage && pageNum === 1);
    const resolved = resolveUnifiedBand(hf, pos, pageNum);
    const bandText = resolved.text;
    const bandAlign = resolved.align;

    const numStr = resolvePageNumberLabel(hf, pos, pageNum);
    const numAlign = hf.pageNumberAlign || 'right';

    const hasAnyVisible = Boolean(bandText.trim() || numStr);
    const isActiveBand =
      isEditable && activeBandEdit?.pos === pos && activeBandEdit?.pageNum === pageNum;

    if (!isEditable && !hasAnyVisible) return null;

    // Header grows downward from fixed top anchor (48px); Footer grows upward from fixed bottom anchor (48px)
    const bandPadL = Math.min(padLeft, Math.max(12, Math.round(paperWidthPx * 0.18)));
    const bandPadR = Math.min(padRight, Math.max(12, Math.round(paperWidthPx * 0.18)));
    const bandMinHeightPx = pos === 'header' ? headerBandHeightPx : footerBandHeightPx;
    const bandFontPx = Math.max(11, Math.min(14, Math.round(11.5 * scale)));
    const bandLinePx = Math.round(bandFontPx * 1.45);
    const bandOuterAnchorPx = Math.round(48 * scale);
    const bandInnerClearPx = Math.round(12 * scale);
    const bandLines = Math.max(1, bandText.split('\n').length);

    const bandPaddingStyle =
      pos === 'header'
        ? { paddingTop: `${bandOuterAnchorPx}px`, paddingBottom: `${bandInnerClearPx}px` }
        : { paddingTop: `${bandInnerClearPx}px`, paddingBottom: `${bandOuterAnchorPx}px` };

    const bandLabel = isFirstPageDiff
      ? pos === 'header'
        ? 'Header halaman pertama'
        : 'Footer halaman pertama'
      : pos === 'header'
      ? 'Header'
      : 'Footer';

    const selectPageNumberFormat = (rawFmt: PageNumberFormat) => {
      updateActiveDoc((d) => ({
        ...d,
        headerFooter: {
          ...d.headerFooter,
          showPageNumbers: true,
          pageNumberPosition: pos,
          pageNumberFormat: rawFmt,
        },
      }));
      setBandNumMenu(null);
    };

    const renderPageNumberMenu = (source: 'number' | 'strip') => {
      if (
        !bandNumMenu ||
        bandNumMenu.pos !== pos ||
        bandNumMenu.pageNum !== pageNum ||
        bandNumMenu.source !== source
      ) {
        return null;
      }
      const curFmt = hf.pageNumberFormat || 'arabic';
      const verticalPos =
        source === 'strip'
          ? pos === 'header'
            ? 'top-[calc(100%+10px)]'
            : 'bottom-[calc(100%+10px)]'
          : pos === 'header'
          ? 'top-full mt-1.5'
          : 'bottom-full mb-1.5';
      return (
        <div
          data-testid="band-num-format-menu"
          data-band-num-wrap="true"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          className={`no-print absolute right-0 z-50 w-64 rounded-md border border-slate-200 bg-white p-1.5 text-slate-800 shadow-xl ${verticalPos}`}
        >
          <div className="mb-1 flex items-center justify-between border-b border-slate-100 px-1.5 pb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
            <span>Format Nomor</span>
            {capsLockOn && (
              <span
                data-testid="band-num-capslock-badge"
                className="rounded bg-blue-50 px-1.5 py-0.5 font-mono text-[9px] text-[#1a73e8]"
              >
                CAPS
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 gap-1">
            {PAGE_NUMBER_FORMAT_OPTIONS.map((opt) => (
              <button
                key={opt.v}
                type="button"
                data-testid={`band-num-fmt-${opt.v}`}
                onClick={() => selectPageNumberFormat(opt.v)}
                className={`flex flex-col rounded px-2 py-1 text-left transition hover:bg-slate-100 ${
                  curFmt === opt.v ? 'bg-blue-50 font-semibold text-[#1a73e8]' : 'text-slate-700'
                }`}
              >
                <span className="font-mono text-[11px]">{opt.shortLabel}</span>
                <span className="text-[9.5px] text-slate-500">{opt.desc}</span>
              </button>
            ))}
          </div>
          {hf.showPageNumbers && hf.pageNumberPosition === pos && (
            <div className="mt-1 border-t border-slate-100 pt-1">
              <button
                type="button"
                data-testid="band-num-disable-btn"
                onClick={() => {
                  updateActiveDoc((d) => ({
                    ...d,
                    headerFooter: { ...d.headerFooter, showPageNumbers: false },
                  }));
                  setBandNumMenu(null);
                }}
                className="block w-full rounded px-2 py-1 text-left text-[11px] font-medium text-red-600 hover:bg-red-50"
              >
                Matikan nomor halaman
              </button>
            </div>
          )}
        </div>
      );
    };

    const renderInteractivePageNumber = (slotKey: string, inlineCenter = false) => {
      if (!numStr) return null;
      if (!isEditable) {
        return (
          <span
            key={slotKey}
            style={{ fontSize: `${bandFontPx}px`, lineHeight: `${bandLinePx}px` }}
            className="paper-band-input inline-flex shrink-0 items-center font-mono"
          >
            {numStr}
          </span>
        );
      }
      return (
        <span
          key={slotKey}
          data-band-num-wrap="true"
          className={`relative inline-flex shrink-0 items-center ${inlineCenter ? 'align-baseline' : ''}`}
        >
          <button
            type="button"
            data-testid={`band-num-${pos}-${pageNum}`}
            title="Klik untuk ubah format nomor (1, 01, i, I, a, A)"
            style={{ fontSize: `${bandFontPx}px`, lineHeight: `${bandLinePx}px` }}
            onMouseDown={(e) => {
              e.stopPropagation();
              setCapsLockOn(Boolean(e.getModifierState?.('CapsLock')));
            }}
            onClick={(e) => {
              e.stopPropagation();
              setBandOptionsOpen(false);
              setBandNumMenu((prev) =>
                prev?.pos === pos && prev?.pageNum === pageNum && prev?.source === 'number'
                  ? null
                  : { source: 'number', pos, pageNum }
              );
            }}
            className="paper-band-input inline-flex cursor-pointer items-center rounded px-1 font-mono transition hover:bg-blue-50/90 hover:text-[#1a73e8]"
          >
            {numStr}
          </button>
          {renderPageNumberMenu('number')}
        </span>
      );
    };

    if (!isActiveBand) {
      const displayText = bandText.length > 0
        ? (bandText.endsWith('\n') ? `${bandText}\u200B` : bandText)
        : '';

      return (
        <div
          data-band={`${pos}-${pageNum}`}
          onClick={() =>
            isEditable &&
            (setActiveBandEdit({ pos, pageNum }), setBandOptionsOpen(false), setBandNumMenu(null))
          }
          style={{
            paddingLeft: `${bandPadL}px`,
            paddingRight: `${bandPadR}px`,
            ...bandPaddingStyle,
            minHeight: `${bandMinHeightPx}px`,
            fontSize: `${bandFontPx}px`,
          }}
          className={`flex w-full gap-2 ${
            pos === 'header' ? 'items-start' : 'items-end'
          } ${hasAnyVisible ? '' : 'no-print'} ${
            isEditable ? 'pointer-events-auto cursor-text' : 'select-none'
          }`}
        >
          {numStr && numAlign === 'left' && renderInteractivePageNumber(`idle-left-${pos}-${pageNum}`)}
          <span
            data-band-text="true"
            style={{
              lineHeight: `${bandLinePx}px`,
              minHeight: `${bandLines * bandLinePx}px`,
              whiteSpace: 'break-spaces',
            }}
            className={`paper-band-input w-full min-w-0 flex-1 break-words ${
              bandAlign === 'left'
                ? 'text-left'
                : bandAlign === 'center'
                ? 'text-center'
                : 'text-right'
            }`}
          >
            {displayText ||
              (numStr && numAlign === 'center'
                ? renderInteractivePageNumber(`idle-center-${pos}-${pageNum}`, true)
                : null)}
          </span>
          {numStr && numAlign === 'right' && renderInteractivePageNumber(`idle-right-${pos}-${pageNum}`)}
        </div>
      );
    }

    const focusKey = `${pos}-${pageNum}`;

    const inputRow = (
      <div
        style={{
          paddingLeft: `${bandPadL}px`,
          paddingRight: `${bandPadR}px`,
          ...bandPaddingStyle,
          minHeight: `${bandMinHeightPx}px`,
          backgroundColor: 'transparent',
        }}
        className={`flex w-full gap-2 ${pos === 'header' ? 'items-start' : 'items-end'}`}
      >
        {numStr && numAlign === 'left' && renderInteractivePageNumber(`edit-left-${pos}-${pageNum}`)}
        <textarea
          key={focusKey}
          ref={(el) => {
            if (el && bandFocusKeyRef.current !== focusKey) {
              bandFocusKeyRef.current = focusKey;
              el.focus({ preventScroll: true });
              const len = el.value.length;
              el.setSelectionRange(len, len);
            }
          }}
          rows={bandLines}
          value={bandText}
          data-band-pos={pos}
          data-band-align={bandAlign}
          aria-label={`${pos} teks`}
          placeholder={pos === 'header' ? 'Ketik teks header…' : 'Ketik teks footer…'}
          onChange={(e) => updateHeaderFooterText(pos, e.target.value, pageNum)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setActiveBandEdit(null);
              setBandOptionsOpen(false);
              setBandNumMenu(null);
            }
          }}
          style={{
            fontSize: `${bandFontPx}px`,
            lineHeight: `${bandLinePx}px`,
            minHeight: `${bandLines * bandLinePx}px`,
            whiteSpace: 'break-spaces',
          }}
          className={`paper-band-input m-0 w-full min-w-0 flex-1 resize-none overflow-hidden border-0 bg-transparent p-0 break-words outline-none placeholder:text-slate-400/80 ${
            bandAlign === 'left'
              ? 'text-left'
              : bandAlign === 'center'
              ? 'text-center'
              : 'text-right'
          }`}
        />
        {numStr && numAlign !== 'left' && renderInteractivePageNumber(`edit-right-${pos}-${pageNum}`)}
      </div>
    );

    const controlStrip = (
      <div
        style={{
          colorScheme: darkPaper ? 'dark' : 'light',
          ...(pos === 'header' ? { top: '100%' } : { bottom: '100%' }),
        }}
        className="paper-band-strip absolute inset-x-0 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-y px-4 py-1.5 text-[11px] shadow-sm"
      >
        <div className="flex items-center gap-2.5">
          <span className="font-semibold">{bandLabel}</span>
        </div>
        <div className="flex items-center gap-3.5">
          <div
            title="Geser posisi teks (Kiri / Tengah / Kanan)"
            className="inline-flex items-center rounded border border-slate-300/80 bg-white/80 p-0.5"
          >
            {(
              [
                { id: 'left', label: 'Rata kiri', icon: <AlignLeft className="h-3 w-3" /> },
                { id: 'center', label: 'Tengah', icon: <AlignCenter className="h-3 w-3" /> },
                { id: 'right', label: 'Rata kanan', icon: <AlignRight className="h-3 w-3" /> },
              ] as const
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                title={s.label}
                aria-label={s.label}
                data-testid={`band-align-${s.id}`}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => updateHeaderFooterAlign(pos, s.id, pageNum)}
                className={`inline-flex h-5 w-5 items-center justify-center rounded transition ${
                  bandAlign === s.id
                    ? 'bg-[#1a73e8] text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {s.icon}
              </button>
            ))}
          </div>
          <label className="flex cursor-pointer items-center gap-1.5 select-none">
            <input
              type="checkbox"
              data-testid="band-different-first-page"
              checked={Boolean(hf.differentFirstPage)}
              onChange={(e) =>
                updateActiveDoc((d) => ({
                  ...d,
                  headerFooter: { ...d.headerFooter, differentFirstPage: e.target.checked },
                }))
              }
              className="h-3.5 w-3.5 rounded border-slate-400 accent-[#1a73e8]"
            />
            <span>Halaman pertama berbeda</span>
          </label>
          <div className="relative">
            <button
              type="button"
              data-testid="band-opsi-btn"
              onClick={() => {
                setBandNumMenu(null);
                setBandOptionsOpen((o) => !o);
              }}
              className="inline-flex items-center gap-0.5 font-medium text-[#1a73e8] hover:underline"
            >
              <span>Opsi</span>
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
            {bandOptionsOpen && (
              <div
                data-testid="band-opsi-menu"
                className={`absolute right-0 z-50 w-44 rounded-md border border-slate-200 bg-white py-1 text-slate-800 shadow-xl ${
                  pos === 'header' ? 'top-full mt-1' : 'bottom-full mb-1'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setBandOptionsOpen(false);
                    setHeaderFooterOpen(true);
                  }}
                  className="block w-full px-3.5 py-2 text-left text-[12px] hover:bg-slate-100"
                >
                  {pos === 'header' ? 'Format header' : 'Format footer'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBandOptionsOpen(false);
                    setHeaderFooterOpen(true);
                  }}
                  className="block w-full px-3.5 py-2 text-left text-[12px] hover:bg-slate-100"
                >
                  Nomor halaman
                </button>
                <button
                  type="button"
                  data-testid="band-hapus-btn"
                  onClick={() => clearBand(pos)}
                  className="block w-full px-3.5 py-2 text-left text-[12px] hover:bg-slate-100"
                >
                  {pos === 'header' ? 'Hapus header' : 'Hapus footer'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );

    return (
      <div
        data-band={`${pos}-${pageNum}`}
        data-band-active="true"
        className="no-print pointer-events-auto relative z-30 w-full shadow-sm"
      >
        {pos === 'header' ? (
          <>
            {inputRow}
            {controlStrip}
          </>
        ) : (
          <>
            {controlStrip}
            {inputRow}
          </>
        )}
      </div>
    );
  };

  const activeLinkAttrs = editor?.getAttributes('link') || {};
  const selectedTextForLink =
    editor && editor.state.selection.to > editor.state.selection.from
      ? editor.state.doc.textBetween(editor.state.selection.from, editor.state.selection.to, ' ')
      : '';

  const canGoBack = tabHistoryCursor > 0;
  const canGoForward = tabHistoryCursor < tabHistory.length - 1;

  const handleGoBack = () => {
    if (!canGoBack) return;
    const nextIdx = tabHistoryCursor - 1;
    const target = tabHistory[nextIdx];
    setTabHistoryCursor(nextIdx);
    if (target) activateTab(target, false);
  };

  const handleGoForward = () => {
    if (!canGoForward) return;
    const nextIdx = tabHistoryCursor + 1;
    const target = tabHistory[nextIdx];
    setTabHistoryCursor(nextIdx);
    if (target) activateTab(target, false);
  };

  return (
    <div
      data-ide-theme={ideTheme}
      className="print-block-reset flex h-screen flex-col overflow-hidden bg-[var(--ide-bg-shell)] text-[var(--ide-text)]"
    >
      <style>{`@media print { @page { size: ${printWIn}in ${printHIn}in; margin: 0; } }`}</style>
      <input
        ref={fileInputRef}
        type="file"
        accept=".docx,.md,.markdown,.html,.htm,.txt,.json"
        className="hidden"
        onChange={handleImportChange}
      />

      {/* Top IDE Title Bar */}
      <IdeTitleBar
        doc={activeDoc}
        isWelcomeActive={isWelcomeActive}
        editor={editor}
        mode={mode}
        sharedAccessLock={sharedAccessLock}
        onToggleStar={() =>
          !sharedAccessLock &&
          !isWelcomeActive &&
          updateActiveDoc((d) => ({ ...d, starred: !d.starred }))
        }
        saveState={saveState}
        showLeftSidebar={leftSidebarOpen && !focusMode}
        onToggleLeftSidebar={() => {
          if (focusMode) setFocusMode(false);
          setLeftSidebarOpen((v) => !v);
        }}
        showBottomPanel={bottomPanelOpen && !focusMode}
        onToggleBottomPanel={() => {
          if (focusMode) setFocusMode(false);
          setBottomPanelOpen((v) => !v);
        }}
        rightPanel={focusMode ? null : rightPanel}
        onToggleRightPanel={(panel) => handleToggleRightPanel(panel)}
        onOpenCollaborate={() => !sharedAccessLock && !isWelcomeActive && setShareOpen(true)}
        ideTheme={ideTheme}
        onToggleIdeTheme={() => setIdeTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        darkPaper={darkPaper}
        showRuler={showRuler}
        spellcheck={spellcheck}
        focusMode={focusMode}
        canGoBack={canGoBack}
        canGoForward={canGoForward}
        onGoBack={handleGoBack}
        onGoForward={handleGoForward}
        sharedSessionBanner={
          sharedDoc
            ? {
                active: true,
                onSaveCopy: headerActions.onMakeCopy,
              }
            : undefined
        }
        actions={headerActions}
      />

      {/* Main Workbench Area */}
      <div className="print-block-reset flex min-h-0 flex-1 overflow-hidden">
        {/* Far-Left Activity Bar */}
        {!focusMode && !sharedAccessLock && (
          <ActivityBar
            activeView={leftSidebarView}
            sidebarOpen={leftSidebarOpen}
            profileActive={profileOpen}
            settingsActive={settingsOpen}
            onSelectLeftView={handleToggleLeftView}
            onOpenProfile={() => setProfileOpen(true)}
            onOpenSettings={() => setSettingsOpen(true)}
            onOpenShortcuts={() => setShortcutsOpen(true)}
          />
        )}

        {/* Primary Left Sidebar + Resize Sash */}
        {!focusMode && !sharedAccessLock && (
          <>
            <PrimarySidebar
              isOpen={leftSidebarOpen}
              width={leftSidebarWidth}
              activeView={leftSidebarView}
              onClose={() => setLeftSidebarOpen(false)}
              activeTabId={activeTabId}
              documents={documents}
              activeDocId={activeDoc.id}
              outline={outline}
              activeHeadingId={activeHeadingId}
              onJumpToHeading={handleJumpToPos}
              onInsertToc={headerActions.onInsertToc}
              onPickTemplate={handlePickTemplate}
              onOpenKopBuilder={() => setBuilderModalMode('kop')}
              onOpenSuratBuilder={() => setBuilderModalMode('surat')}
              onOpenSignatureBuilder={() => setBuilderModalMode('signature')}
              onSelectDoc={handleSelectDoc}
              onOpenSearchMatch={handleOpenSearchMatch}
              onNewBlank={() => setNewBlankChooserOpen(true)}
              onImportFile={() => fileInputRef.current?.click()}
              onDuplicateDoc={handleDuplicateDoc}
              onToggleStarDoc={(id) =>
                setDocuments((prev) => {
                  const next = prev.map((d) => (d.id === id ? { ...d, starred: !d.starred } : d));
                  saveDocuments(next);
                  return next;
                })
              }
              onTrashDoc={handleTrashDoc}
              onRestoreDoc={(id) => {
                setDocuments((prev) => {
                  const next = prev.map((d) => (d.id === id ? { ...d, trashed: false } : d));
                  saveDocuments(next);
                  return next;
                });
                handleSelectDoc(id);
                notify('Restored document');
              }}
              onDeleteForever={(id) => {
                setDocuments((prev) => {
                  const next = prev.filter((d) => d.id !== id);
                  saveDocuments(next);
                  return next;
                });
                notify('Permanently deleted document');
              }}
              canEdit={mode === 'editing' && !isWelcomeActive}
              activeDocKind={activeDoc.docKind}
              presentationContent={liveFullDocContent}
              aspectRatio={activeDoc.presentationMeta?.aspectRatio || '16:9'}
              pageColor={activeDoc.pageSetup.pageColor}
              decorTheme={activeDoc.presentationMeta?.decorTheme}
              slideDecorThemes={activeDoc.presentationMeta?.slideDecorThemes}
              slideNames={activeDoc.presentationMeta?.slideNames}
              defaultTransition={activeDoc.presentationMeta?.transition}
              slideTransitions={activeDoc.presentationMeta?.slideTransitions}
              activeSlideIndex={activeSlideIndex}
              onSelectSlide={handleSelectSlide}
              onAddSlide={handleAddSlide}
              onMoveSlide={handleMoveSlide}
              onDeleteSlide={handleDeleteSlide}
              onResetSlides={handleResetAllSlides}
              onRenameSlide={handleRenameSlide}
              onChangeSlideTransition={handleChangeSlideTransition}
            />
            {leftSidebarOpen && (
              <div
                data-dragging={draggingSash === 'left'}
                onMouseDown={(e) => startSashResize('left', e)}
                className="no-print ide-sash-x shrink-0 bg-transparent"
              />
            )}
          </>
        )}

        {/* Center Workbench Column (Editor Tabs + Editor/Welcome + Bottom Panel) */}
        <div className="print-block-reset flex min-w-0 flex-1 flex-col overflow-hidden">
          {!sharedAccessLock && (
            <EditorTabBar
              openTabIds={openTabIds}
              activeTabId={activeTabId}
              documents={documents}
              activeDoc={activeDoc}
              saveState={saveState}
              canEdit={mode === 'editing'}
              outline={outline}
              activeHeadingId={activeHeadingId}
              zoom={zoom}
              focusMode={focusMode}
              onSelectTab={(tabId) => activateTab(tabId)}
              onCloseTab={handleCloseTab}
              onNewBlank={() => setNewBlankChooserOpen(true)}
              onRenameDoc={(title) => {
                if (mode !== 'editing') return;
                const liveJson = liveFullDocContent;
                const words = computeDocumentStats(liveJson).words;
                updateActiveDoc((d) => ({
                  ...d,
                  title,
                  content: liveJson,
                  versions: [
                    createVersionSnapshot(
                      { ...d, title, content: liveJson },
                      'Renamed document',
                      summarizeContentChange(words, words, d.title, title)
                    ),
                    ...d.versions,
                  ].slice(0, 50),
                }));
              }}
              onJumpToHeading={handleJumpToPos}
              onOpenQuickOpen={() => openCommandPaletteWith('')}
              onOpenPageSetup={() => mode === 'editing' && setPageSetupOpen(true)}
              onToggleFocusMode={() => setFocusMode((v) => !v)}
            />
          )}

          {/* Active Tab Content Area */}
          <div className="print-block-reset flex min-h-0 flex-1 flex-col overflow-hidden">
            {isWelcomeActive && (
              <WelcomeTabView
                documents={documents}
                onCreateFromTemplate={handlePickTemplate}
                onNewBlank={() => setNewBlankChooserOpen(true)}
                onOpenDoc={handleSelectDoc}
                onRestoreVersionAndOpen={handleRestoreVersionAndOpen}
                onImportFile={() => fileInputRef.current?.click()}
                onDuplicateDoc={handleDuplicateDoc}
                onToggleStarDoc={(id) =>
                  setDocuments((prev) => {
                    const next = prev.map((d) => (d.id === id ? { ...d, starred: !d.starred } : d));
                    saveDocuments(next);
                    return next;
                  })
                }
                onTrashDoc={handleTrashDoc}
                onRestoreDoc={(id) => {
                  setDocuments((prev) => {
                    const next = prev.map((d) => (d.id === id ? { ...d, trashed: false } : d));
                    saveDocuments(next);
                    return next;
                  });
                  notify('Restored document');
                }}
                onDeleteForever={(id) => {
                  setDocuments((prev) => {
                    const next = prev.filter((d) => d.id !== id);
                    saveDocuments(next);
                    return next;
                  });
                  notify('Permanently deleted document');
                }}
                onOpenCommandPalette={() => openCommandPaletteWith('>')}
                onOpenBottomPanel={() => setBottomPanelOpen(true)}
              />
            )}

            {/* Keep TipTap Editor mounted so Pagination & Selection survive Welcome tab switches */}
            <div className={isWelcomeActive ? 'hidden' : 'print-block-reset flex min-h-0 flex-1 flex-col overflow-hidden'}>
              {isSpreadsheet ? (
                <SpreadsheetToolbar
                  mode={mode}
                  canEdit={mode === 'editing'}
                  canDownload={canDownload}
                  data={activeSpreadsheetData}
                  selection={sheetSelection}
                  zoom={zoom}
                  canUndo={headerActions.canUndo}
                  canRedo={headerActions.canRedo}
                  formatPainterActive={Boolean(copiedSheetStyle)}
                  onUndo={handleUndo}
                  onRedo={handleRedo}
                  onChangeZoom={setZoom}
                  onPrint={() => canDownload && window.print()}
                  onOpenFind={() => headerActions.onOpenFindReplace(false)}
                  onToggleFormatPainter={handleToggleSheetFormatPainter}
                  onApplyStyle={handleSheetStyle}
                  onApplyBorders={handleSheetBorders}
                  onMergeCells={handleSheetMergeCells}
                  onInsertFormula={handleSheetFormula}
                  onSortColumn={handleSheetSort}
                  onAddRows={(n) =>
                    updateSpreadsheetData((prev) => ({ ...prev, rowCount: prev.rowCount + n }))
                  }
                  onAddCol={() =>
                    updateSpreadsheetData((prev) => ({ ...prev, colCount: prev.colCount + 1 }))
                  }
                  onToggleFreezeRow={() =>
                    updateSpreadsheetData((prev) => ({
                      ...prev,
                      frozenRows: prev.frozenRows === 1 ? 0 : 1,
                    }))
                  }
                  onOpenComments={() => setRightPanel('comments')}
                  onInsertLink={() => {
                    const url = window.prompt('Masukkan URL tautan untuk sel aktif:');
                    if (url && url.trim()) {
                      const k = cellKey(sheetSelection.anchorRow, sheetSelection.anchorCol);
                      updateSpreadsheetData((prev) => ({
                        ...prev,
                        cells: {
                          ...prev.cells,
                          [k]: {
                            raw: prev.cells[k]?.raw || url.trim(),
                            style: {
                              ...(prev.cells[k]?.style || {}),
                              underline: true,
                              color: '#1a73e8',
                            },
                          },
                        },
                      }));
                    }
                  }}
                  onInsertSummaryChart={() => handleSheetFormula('SUM')}
                />
              ) : isPresentation ? (
                <PresentationToolbar
                  editor={editor}
                  editorTick={editorTick}
                  mode={mode}
                  canDownload={canDownload}
                  pageSetup={activeDoc.pageSetup}
                  presentationMeta={activeDoc.presentationMeta}
                  zoom={zoom}
                  canUndo={headerActions.canUndo}
                  canRedo={headerActions.canRedo}
                  formatPainterActive={Boolean(copiedFormat)}
                  onUndo={handleUndo}
                  onRedo={handleRedo}
                  onChangeZoom={setZoom}
                  onPrint={() => canDownload && window.print()}
                  onOpenFind={() => headerActions.onOpenFindReplace(false)}
                  onToggleFormatPainter={handleToggleFormatPainter}
                  onAddComment={handleStartComment}
                  onAddNewSlide={handlePptAddSlide}
                  onDuplicateSlide={handlePptDuplicateSlide}
                  onApplySlideLayout={handlePptApplyLayout}
                  onUpdatePageSetup={(pageSetup: PageSetup) => {
                    if (mode !== 'editing') return;
                    recordPageSetupHistory(activeDoc.pageSetup, pageSetup);
                    updateActiveDoc((d) => ({ ...d, pageSetup }));
                  }}
                  onUpdatePresentationMeta={(presentationMeta: PresentationMeta) => {
                    if (mode !== 'editing') return;
                    updateActiveDoc((d) => ({ ...d, presentationMeta }));
                  }}
                  onStartSlideshow={() => setSlideshowOpen(true)}
                  onOpenImage={() => mode === 'editing' && setImageDialogOpen(true)}
                  onOpenLink={() => mode === 'editing' && setLinkDialogOpen(true)}
                  activeTool={slideActiveTool}
                  onChangeActiveTool={setSlideActiveTool}
                  onQuickInsertSlideElement={handleQuickInsertSlideElement}
                />
              ) : (
                <FormattingToolbar
                  editor={editor}
                  editorTick={editorTick}
                  mode={mode}
                  zoom={zoom}
                  spellcheck={spellcheck}
                  onToggleSpellcheck={() => setSpellcheck((v) => !v)}
                  onChangeZoom={setZoom}
                  onPrint={() => canDownload && window.print()}
                  onOpenLink={() => mode === 'editing' && setLinkDialogOpen(true)}
                  onOpenImage={() => mode === 'editing' && setImageDialogOpen(true)}
                  onAddComment={handleStartComment}
                  onOpenFind={() => headerActions.onOpenFindReplace(false)}
                  activeBandAlign={
                    activeBandEdit
                      ? resolveUnifiedBand(
                          activeDoc.headerFooter,
                          activeBandEdit.pos,
                          activeBandEdit.pageNum
                        ).align
                      : null
                  }
                  onAlignActiveBand={(align) => {
                    if (activeBandEdit) {
                      updateHeaderFooterAlign(activeBandEdit.pos, align, activeBandEdit.pageNum);
                    }
                  }}
                  canDownload={canDownload}
                  canUndo={headerActions.canUndo}
                  canRedo={headerActions.canRedo}
                  onUndo={handleUndo}
                  onRedo={handleRedo}
                  formatPainterActive={Boolean(copiedFormat)}
                  onToggleFormatPainter={handleToggleFormatPainter}
                  focusMode={focusMode}
                  onExitFocusMode={() => setFocusMode(false)}
                />
              )}

              {/* Split Horizontal Container (Main Paper Desk) */}
              <div className="print-block-reset flex min-h-0 flex-1 overflow-hidden">
                <main
                  ref={scrollContainerRef}
                  data-editor-scroll="true"
                  className={`print-scroll-reset relative flex-1 overflow-auto bg-[var(--ide-bg-desk)] transition-colors ${
                    darkPaper
                      ? 'ide-dark-paper'
                      : isDarkHexColor(activeDoc.pageSetup.pageColor)
                        ? 'ide-dark-surface'
                        : ''
                  } ${copiedFormat && mode === 'editing' ? 'cursor-crosshair' : ''}`}
                >
                  {showRuler && !focusMode && !isSpreadsheet && !isPresentation && (
                    <div className="no-print sticky top-0 z-15 min-w-max">
                      <EditorRuler
                        pageSetup={activeDoc.pageSetup}
                        paperWidthPx={activeDoc.pageSetup.pageless ? undefined : paperWidthPx}
                        zoom={zoom}
                        canEdit={mode === 'editing'}
                        onUpdateMargins={(left, right) =>
                          mode === 'editing' &&
                          updateActiveDoc((d) => ({
                            ...d,
                            pageSetup: {
                              ...d.pageSetup,
                              marginPreset: 'custom',
                              margins: { ...d.pageSetup.margins, left, right },
                            },
                          }))
                        }
                        onCommitMargins={(before, after) => {
                          const prevSetup: PageSetup = {
                            ...activeDoc.pageSetup,
                            margins: { ...activeDoc.pageSetup.margins, ...before },
                          };
                          const nextSetup: PageSetup = {
                            ...activeDoc.pageSetup,
                            marginPreset: 'custom',
                            margins: { ...activeDoc.pageSetup.margins, ...after },
                          };
                          recordPageSetupHistory(prevSetup, nextSetup);
                        }}
                        onOpenPageSetup={() => mode === 'editing' && setPageSetupOpen(true)}
                      />
                    </div>
                  )}

                  {isSpreadsheet ? (
                    <div className="flex h-full min-h-[calc(100vh-140px)] w-full flex-col p-0">
                      <SpreadsheetCanvas
                        data={activeSpreadsheetData}
                        canEdit={mode === 'editing'}
                        darkPaper={darkPaper}
                        zoom={zoom}
                        selection={sheetSelection}
                        onChangeSelection={handleSheetSelectionChange}
                        onChangeData={updateSpreadsheetData}
                      />
                      {/* Keep TipTap instance mounted cleanly in background while viewing spreadsheet */}
                      <div className="hidden">
                        <EditorContent editor={editor} />
                      </div>
                    </div>
                  ) : activeDoc.pageSetup.pageless ? (
                    <div className="w-full px-3 pt-3 pb-10">
                      <div
                        ref={paperRef}
                        data-doc-kind={activeDoc.docKind || 'document'}
                        style={{
                          width: zoom > 100 ? `${zoom}%` : '100%',
                          minHeight: '680px',
                          backgroundColor: activeDoc.pageSetup.pageColor || '#FFFFFF',
                          paddingTop: `${padTop}px`,
                          paddingRight: `${padRight}px`,
                          paddingBottom: `${padBottom}px`,
                          paddingLeft: `${padLeft}px`,
                        }}
                        className="print-paper-reset pageless-surface relative flex flex-col justify-start rounded-none border border-[var(--ide-border-strong)] shadow-none"
                      >
                        {(() => {
                          const band = renderEditableBand('header', 1);
                          if (!band) return null;
                          return (
                            <div
                              style={{ left: 0, right: 0, top: 0 }}
                              className="absolute z-25"
                            >
                              {band}
                            </div>
                          );
                        })()}

                        <div
                          data-columns={activeDoc.pageSetup.columns || 1}
                          onMouseDown={() => {
                            if (activeBandEdit) {
                              setActiveBandEdit(null);
                              setBandOptionsOpen(false);
                            }
                          }}
                          className={
                            isPresentation
                              ? 'cakrawala-editor relative z-10 my-auto w-full'
                              : 'cakrawala-editor relative z-10 flex-1'
                          }
                          style={{
                            fontSize: `${11 * scale}pt`,
                          }}
                        >
                          <EditorContent editor={editor} />
                        </div>

                        {(() => {
                          const band = renderEditableBand('footer', 1);
                          if (!band) return null;
                          return (
                            <div
                              style={{ left: 0, right: 0, bottom: 0 }}
                              className="absolute z-25"
                            >
                              {band}
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  ) : (
                    <div
                      className={`print-block-reset mx-auto flex min-w-max justify-center px-4 ${
                        isPresentation
                          ? 'min-h-full items-center py-3'
                          : 'pt-4 pb-10'
                      }`}
                    >
                      <div
                        ref={paperRef}
                        data-doc-kind={activeDoc.docKind || 'document'}
                        data-slide-tool={isPresentation ? slideActiveTool : undefined}
                        style={{
                          width: `${paperWidthPx}px`,
                          ...(isPresentation
                            ? { height: `${paperMinHeightPx}px`, overflow: 'visible' as const }
                            : {
                                minHeight: `${
                                  measuredPageCount * paperMinHeightPx +
                                  Math.max(0, measuredPageCount - 1) * 20
                                }px`,
                              }),
                          paddingTop: `${padTop}px`,
                          paddingRight: `${padRight}px`,
                          paddingBottom: `${padBottom}px`,
                          paddingLeft: `${padLeft}px`,
                          backgroundColor: 'transparent',
                        }}
                        className="print-paper-reset relative flex shrink-0 flex-col justify-start"
                      >
                        {/* Physical Separated Paper Sheets (sharp square edges, zero shadow) */}
                        <div className="no-print pointer-events-none absolute inset-x-0 top-0 z-0">
                          {Array.from({ length: isPresentation ? 1 : Math.max(1, measuredPageCount) }, (_, idx) => {
                            const topPx = idx * (paperMinHeightPx + 20);
                            return (
                                <div
                                  key={idx}
                                  data-page-number={idx + 1}
                                  style={{
                                    top: `${topPx}px`,
                                    height: `${paperMinHeightPx}px`,
                                    backgroundColor: activeDoc.pageSetup.pageColor || '#FFFFFF',
                                  }}
                                  className="page-sheet-card absolute left-0 w-full overflow-hidden rounded-none border border-[var(--ide-border-strong)] shadow-none"
                                >
                                  {isPresentation && idx === 0 && (
                                    <SlideDecorLayer
                                      decorTheme={
                                        activeDoc.presentationMeta?.slideDecorThemes?.[
                                          activeSlideIndex
                                        ] ?? activeDoc.presentationMeta?.decorTheme
                                      }
                                      slideIndex={activeSlideIndex}
                                      totalSlides={activeSlideCount}
                                    />
                                  )}
                                </div>
                            );
                          })}
                        </div>

                        {/* Interactive Direct-on-Paper Header & Footer Margin Zones (Document only, never Slides) */}
                        {!isPresentation && (
                          <div className="pointer-events-none absolute inset-x-0 top-0 z-25">
                            {Array.from({ length: Math.max(1, measuredPageCount) }, (_, idx) => {
                              const topPx = idx * (paperMinHeightPx + 20);
                              const headerBand = renderEditableBand('header', idx + 1);
                              const footerBand = renderEditableBand('footer', idx + 1);
                              return (
                                <div
                                  key={idx}
                                  style={{
                                    top: `${topPx}px`,
                                    height: `${paperMinHeightPx}px`,
                                  }}
                                  className="absolute left-0 w-full"
                                >
                                  {headerBand && (
                                    <div style={{ left: 0, right: 0, top: 0 }} className="absolute">
                                      {headerBand}
                                    </div>
                                  )}

                                  {footerBand && (
                                    <div style={{ left: 0, right: 0, bottom: 0 }} className="absolute">
                                      {footerBand}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* Single Unified ProseMirror Document Surface (active slide only for Presentations) */}
                        <div
                          data-columns={isPresentation ? 1 : activeDoc.pageSetup.columns || 1}
                          onMouseDown={() => {
                            if (activeBandEdit) {
                              setActiveBandEdit(null);
                              setBandOptionsOpen(false);
                            }
                          }}
                          className={
                            isPresentation
                              ? 'cakrawala-editor relative z-10 my-auto w-full'
                              : 'cakrawala-editor relative z-10 flex-1'
                          }
                          style={{
                            fontSize: `${11 * scale}pt`,
                          }}
                        >
                          <EditorContent editor={editor} />
                        </div>

                        {isPresentation && mode === 'editing' && (
                          <SlideInteractiveOverlay
                            editor={editor}
                            editorTick={editorTick}
                            scale={effectiveScale}
                            paperRef={paperRef}
                            activeTool={slideActiveTool}
                            onSwitchToTextTool={() => setSlideActiveTool('text')}
                            onRequestImageUpload={() => setImageDialogOpen(true)}
                            notify={notify}
                          />
                        )}
                      </div>
                    </div>
                  )}
                </main>
              </div>
            </div>
          </div>

          {/* Bottom Panel Sash + Drawer (Khusus untuk Slides / Presentasi) */}
          {!focusMode && bottomPanelOpen && !isWelcomeActive && isPresentation && (
            <>
              <div
                data-dragging={draggingSash === 'bottom'}
                onMouseDown={(e) => startSashResize('bottom', e)}
                className="no-print ide-sash-y shrink-0 bg-transparent"
              />
              <BottomPanel
                isOpen={bottomPanelOpen}
                height={bottomPanelHeight}
                onClose={() => setBottomPanelOpen(false)}
                stats={stats}
                isWelcomeActive={isWelcomeActive}
                docKind={activeDoc.docKind}
                content={liveFullDocContent}
                aspectRatio={activeDoc.presentationMeta?.aspectRatio || '16:9'}
                pageColor={activeDoc.pageSetup.pageColor}
                decorTheme={activeDoc.presentationMeta?.decorTheme}
                slideDecorThemes={activeDoc.presentationMeta?.slideDecorThemes}
                slideNames={activeDoc.presentationMeta?.slideNames}
                activeSlideIndex={activeSlideIndex}
                canEdit={mode === 'editing'}
                outline={outline}
                onSelectSlide={handleSelectSlide}
                onSelectPage={handleSelectPage}
                onSelectHeading={handleJumpToPos}
                onAddSlide={handleAddSlide}
                onMoveSlide={handleMoveSlide}
                onDeleteSlide={handleDeleteSlide}
                onOpenGenerateAi={handleOpenGenerateAi}
              />
            </>
          )}
        </div>

        {/* Secondary Right Sidebar Sash + Inspector/Comments/Edit Log */}
        {!focusMode && rightPanel && !isWelcomeActive && (
          <>
            <div
              data-dragging={draggingSash === 'right'}
              onMouseDown={(e) => startSashResize('right', e)}
              className="no-print ide-sash-x shrink-0 bg-transparent"
            />
            <InspectorSidebar
              panel={rightPanel}
              width={rightSidebarWidth}
              onChangePanel={setRightPanel}
              onClose={() => setRightPanel(null)}
              mode={mode}
              doc={activeDoc}
              userProfile={userProfile}
              stats={stats}
              onUpdatePageSetup={(pageSetup: PageSetup) => {
                if (mode !== 'editing') return;
                recordPageSetupHistory(activeDoc.pageSetup, pageSetup);
                updateActiveDoc((d) => ({ ...d, pageSetup }));
              }}
              onOpenFullPageSetup={() => mode === 'editing' && setPageSetupOpen(true)}
              activeSlideIndex={activeSlideIndex}
              slideCount={activeSlideCount}
              onUpdatePresentationMeta={(presentationMeta: PresentationMeta) => {
                if (mode !== 'editing') return;
                updateActiveDoc((d) => ({ ...d, presentationMeta }));
              }}
              onApplySlideTemplateDeck={handleApplySlideTemplateDeck}
              onApplySingleSlidePreset={handleApplySingleSlidePreset}
              comments={activeDoc.comments}
              activeCommentId={activeCommentId}
              pendingQuote={pendingCommentRange ? pendingCommentRange.quote : null}
              onSubmitNewComment={handleSubmitNewComment}
              onCancelNewComment={() => setPendingCommentRange(null)}
              onSelectComment={handleSelectComment}
              onReplyComment={(commentId, text) => {
                if (mode === 'viewing') return;
                updateActiveDoc((d) => ({
                  ...d,
                  comments: d.comments.map((c) =>
                    c.id === commentId
                      ? {
                          ...c,
                          replies: [
                            ...c.replies,
                            {
                              id: generateId('rep'),
                              author: getLocalAuthorName(),
                              authorColor: '#2563EB',
                              content: text,
                              createdAt: new Date().toISOString(),
                            },
                          ],
                        }
                      : c
                  ),
                }));
              }}
              onToggleResolveComment={(commentId) => {
                if (mode === 'viewing') return;
                updateActiveDoc((d) => ({
                  ...d,
                  comments: d.comments.map((c) =>
                    c.id === commentId ? { ...c, resolved: !c.resolved } : c
                  ),
                }));
              }}
              onDeleteComment={(commentId) => {
                if (mode === 'viewing') return;
                if (editor) {
                  editor.commands.unsetComment(commentId);
                }
                const json = editor
                  ? composeFullDocJson(activeDoc, editor.getJSON(), activeSlideIndexRef.current)
                  : activeDoc.content;
                updateActiveDoc((d) => ({
                  ...d,
                  content: json,
                  comments: d.comments.filter((c) => c.id !== commentId),
                }));
              }}
              isOwnerSession={!sharedAccessLock}
              onOpenCollaborate={() => !sharedAccessLock && setShareOpen(true)}
              onAddTask={(input) => {
                if (!canModifyTasks) return;
                const ownerEmails = new Set(
                  (activeDoc.share?.collaborators || [])
                    .filter((c) => c.role === 'owner')
                    .map((c) => c.email.toLowerCase())
                );
                if (
                  !sharedAccessLock &&
                  input.assigneeEmail &&
                  (ownerEmails.has(input.assigneeEmail.toLowerCase()) ||
                    input.assigneeEmail.toLowerCase() === userProfile.email.toLowerCase())
                ) {
                  return;
                }
                const profile = getLocalUserProfile();
                const entry: DocumentTask = {
                  id: generateId('task'),
                  assignee: input.assignee,
                  assigneeEmail: input.assigneeEmail,
                  assigneeColor: input.assigneeColor,
                  time: input.time,
                  day: input.day,
                  month: input.month,
                  year: input.year,
                  note: input.note,
                  author: profile.name,
                  authorColor: profile.avatarColor,
                  createdAt: new Date().toISOString(),
                  completed: false,
                };
                commitTaskUpdate((prev) => [entry, ...prev], 'Tugas berhasil ditambahkan');
              }}
              onToggleTaskComplete={(taskId) =>
                commitTaskUpdate((prev) =>
                  prev.map((t) => (t.id === taskId ? { ...t, completed: !t.completed } : t))
                )
              }
              onDeleteTask={(taskId) =>
                commitTaskUpdate((prev) => prev.filter((t) => t.id !== taskId))
              }
            />
          </>
        )}
      </div>

      {/* Bottom VS Code Status Bar */}
      {!focusMode && (
        <StatusBar
          isWelcomeActive={isWelcomeActive}
          docKind={activeDoc.docKind}
          aspectRatio={activeDoc.presentationMeta?.aspectRatio || '16:9'}
          slideCount={activeSlideCount}
          stats={stats}
          pageSetup={activeDoc.pageSetup}
          mode={mode}
          zoom={zoom}
          cursorContext={cursorContext}
          selectionWords={selectionWords}
          spellcheck={spellcheck}
          showRuler={showRuler}
          onChangeZoom={setZoom}
          onOpenWordCount={() => setWordCountOpen(true)}
          onTogglePageless={headerActions.onTogglePageless}
          onToggleBottomPanel={() => setBottomPanelOpen((v) => !v)}
          onToggleSpellcheck={headerActions.onToggleSpellcheck}
          onToggleRuler={headerActions.onToggleRuler}
          onToggleFocusMode={headerActions.onToggleFocusMode}
        />
      )}

      {/* Contextual Selection Bubble Menu */}
      {!isWelcomeActive && (
        <SelectionBubbleMenu
          editor={editor}
          mode={mode}
          onOpenLink={() => mode === 'editing' && setLinkDialogOpen(true)}
          onAddComment={handleStartComment}
        />
      )}

      {/* Floating Link Preview Bar when cursor rests inside a link */}
      {linkFloating && !isWelcomeActive && (
        <div
          style={{ top: `${linkFloating.top}px`, left: `${linkFloating.left}px` }}
          className="no-print fixed z-40 flex items-center gap-2 rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] px-2.5 py-1.5 text-xs shadow-xl"
        >
          <a
            href={linkFloating.href}
            target="_blank"
            rel="noopener noreferrer"
            className="flex max-w-[200px] items-center gap-1 truncate font-medium text-[var(--ide-accent)] hover:underline"
          >
            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{linkFloating.href}</span>
          </a>
          {mode === 'editing' && (
            <>
              <button
                type="button"
                onClick={() => setLinkDialogOpen(true)}
                title="Edit link"
                className="rounded p-1 text-[var(--ide-text-muted)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
              >
                <Pencil className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => {
                  editor?.chain().focus().extendMarkRange('link').unsetLink().run();
                  setLinkFloating(null);
                }}
                title="Remove link"
                className="rounded p-1 text-[var(--ide-text-muted)] hover:bg-red-500/15 hover:text-red-400"
              >
                <Link2Off className="h-3 w-3" />
              </button>
            </>
          )}
        </div>
      )}

      {/* Find & Replace */}
      <FindReplaceBar
        editor={editor}
        isOpen={findOpen && !isWelcomeActive}
        showReplace={findWithReplace}
        canEdit={mode === 'editing'}
        onClose={() => setFindOpen(false)}
        onToggleReplace={setFindWithReplace}
      />

      {/* Unified Quick Open & Command Palette */}
      <CommandPalette
        isOpen={commandPaletteOpen}
        initialPrefix={commandPalettePrefix}
        items={commandItems}
        documents={documents}
        outline={outline}
        onOpenDoc={handleSelectDoc}
        onCreateFormat={handleCreateFormat}
        onOpenScanner={() => setScanModalOpen(true)}
        onOpenZoom={() => {
          setZoomMinimized(false);
          setZoomModalOpen(true);
        }}
        onOpenSpotify={() => {
          setSpotifyOpen(true);
          setSpotifyMinimized(false);
        }}
        onJumpToHeading={handleJumpToPos}
        onClose={() => setCommandPaletteOpen(false)}
      />

      {/* Modals */}
      <ShareModal
        isOpen={shareOpen && !sharedAccessLock}
        doc={getLiveDocForExport()}
        onClose={() => setShareOpen(false)}
        onUpdateShare={(share: ShareSettings) => updateActiveDoc((d) => ({ ...d, share }))}
      />

      <PageSetupModal
        isOpen={pageSetupOpen && mode === 'editing'}
        pageSetup={activeDoc.pageSetup}
        onClose={() => setPageSetupOpen(false)}
        onSave={(pageSetup: PageSetup) => {
          recordPageSetupHistory(activeDoc.pageSetup, pageSetup);
          updateActiveDoc((d) => ({ ...d, pageSetup }));
        }}
      />

      <HeaderFooterModal
        isOpen={headerFooterOpen && mode === 'editing'}
        config={activeDoc.headerFooter}
        onClose={() => setHeaderFooterOpen(false)}
        onSave={(headerFooter: HeaderFooterConfig) =>
          updateActiveDoc((d) => ({ ...d, headerFooter }))
        }
      />

      <WordCountDialog
        isOpen={wordCountOpen}
        stats={stats}
        onClose={() => setWordCountOpen(false)}
      />

      <TemplatesDialog
        isOpen={templatesOpen}
        onClose={() => setTemplatesOpen(false)}
        onSelectTemplate={handlePickTemplate}
      />

      <TemplateAiModal
        template={pendingAiTemplate}
        onClose={() => {
          setPendingAiTemplate(null);
          setPendingAiReplaceCurrent(false);
        }}
        onUseStarter={(tpl) => {
          if (pendingAiReplaceCurrent) {
            setPendingAiTemplate(null);
            setPendingAiReplaceCurrent(false);
            return;
          }
          createFromTemplate(tpl);
        }}
        onCreateGenerated={(tpl, generated) => {
          if (pendingAiReplaceCurrent && !isWelcomeActive) {
            updateActiveDoc((d) => ({
              ...d,
              title: generated.title || d.title,
              content: generated.content,
            }));
            if (activeDoc.docKind === 'presentation') {
              activeSlideIndexRef.current = 0;
              setActiveSlideIndex(0);
              loadActiveSlideIntoEditor(splitSlidesFromJson(generated.content)[0]);
            } else {
              editor?.commands.setContent(generated.content);
            }
            setPendingAiReplaceCurrent(false);
            notify(
              activeDoc.docKind === 'presentation'
                ? 'Slide presentasi AI berhasil diterapkan'
                : 'Konten dokumen AI berhasil diterapkan'
            );
            return;
          }
          setPendingAiReplaceCurrent(false);
          createFromTemplate(tpl, generated);
        }}
      />

      <KopSuratSignatureModal
        mode={builderModalMode}
        targetDocTitle={openedWordTargetDoc?.title}
        onClose={() => setBuilderModalMode(null)}
        onApplyNodes={(nodes, placement) => {
          const actionLabel =
            placement === 'replace' ? 'Surat' : placement === 'top' ? 'Kop surat' : 'Tanda tangan';
          const fallbackTitle =
            placement === 'replace' || placement === 'top' ? 'Surat Resmi' : 'Dokumen Bertanda Tangan';
          applyNodesToWordTarget(nodes, placement, actionLabel, fallbackTitle);
        }}
      />

      <ScanDocumentModal
        isOpen={scanModalOpen}
        targetDocTitle={openedWordTargetDoc?.title}
        onClose={() => setScanModalOpen(false)}
        onInsertScanPages={(nodes, createNewDoc) => {
          applyNodesToWordTarget(
            nodes,
            createNewDoc ? 'replace' : 'cursor',
            'Hasil scan dokumen',
            'Dokumen Hasil Scan',
            createNewDoc
          );
        }}
      />

      <InsertTableDialog
        isOpen={tableDialogOpen && mode === 'editing'}
        onClose={() => setTableDialogOpen(false)}
        onInsert={(rows, cols, withHeaderRow) => {
          editor?.chain().focus().insertTable({ rows, cols, withHeaderRow }).run();
        }}
      />

      <InsertImageDialog
        isOpen={imageDialogOpen && mode === 'editing'}
        onClose={() => setImageDialogOpen(false)}
        onInsert={({ src, alt, widthPct }) => {
          editor
            ?.chain()
            .focus()
            .setImage({ src, alt })
            .updateAttributes('image', { widthPct, align: 'center' })
            .run();
        }}
      />

      <InsertLinkDialog
        isOpen={linkDialogOpen && mode === 'editing'}
        initialUrl={activeLinkAttrs.href || ''}
        initialText={selectedTextForLink}
        hasActiveLink={Boolean(editor?.isActive('link'))}
        onClose={() => setLinkDialogOpen(false)}
        onApply={(url, text) => {
          if (!editor) return;
          if (editor.state.selection.empty && text) {
            editor
              .chain()
              .focus()
              .insertContent(`<a href="${url}">${text}</a>`)
              .run();
          } else if (editor.isActive('link')) {
            editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
          } else {
            editor.chain().focus().setLink({ href: url }).run();
          }
        }}
        onRemove={() => {
          editor?.chain().focus().extendMarkRange('link').unsetLink().run();
        }}
      />

      <SpecialCharsDialog
        isOpen={specialCharsOpen && mode === 'editing'}
        onClose={() => setSpecialCharsOpen(false)}
        onInsertSymbol={(symbol) => {
          editor?.chain().focus().insertContent(symbol).run();
        }}
      />

      <ProfileDialog
        isOpen={profileOpen}
        profile={userProfile}
        onSave={(next) => {
          const clean = setLocalUserProfile(next);
          setUserProfile(clean);
          setDocuments((prevDocs) => {
            const updatedDocs = prevDocs.map((d) => ({
              ...d,
              share: {
                ...d.share,
                collaborators: d.share.collaborators.map((c) =>
                  c.role === 'owner'
                    ? { ...c, name: clean.name, email: clean.email, avatarColor: clean.avatarColor }
                    : c
                ),
              },
            }));
            saveDocuments(updatedDocs);
            return updatedDocs;
          });
          notify(`Profile updated (${clean.name})`);
        }}
        onClose={() => setProfileOpen(false)}
      />

      <SettingsDialog
        isOpen={settingsOpen}
        ideTheme={ideTheme}
        darkPaper={darkPaper}
        showRuler={showRuler}
        spellcheck={spellcheck}
        zoom={zoom}
        onSetIdeTheme={setIdeTheme}
        onToggleDarkPaper={() => setDarkPaper((v) => !v)}
        onToggleRuler={() => setShowRuler((v) => !v)}
        onToggleSpellcheck={() => setSpellcheck((v) => !v)}
        onSetZoom={setZoom}
        onOpenPageSetup={() => mode === 'editing' && !isWelcomeActive && setPageSetupOpen(true)}
        onClose={() => setSettingsOpen(false)}
      />

      <ShortcutsDialog isOpen={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />

      <PresentationSlideshowModal
        isOpen={slideshowOpen}
        title={activeDoc.title}
        content={liveFullDocContent}
        pageColor={activeDoc.pageSetup.pageColor || '#FFFFFF'}
        aspectRatio={activeDoc.presentationMeta?.aspectRatio || '16:9'}
        transition={activeDoc.presentationMeta?.transition || 'fade'}
        slideTransitions={activeDoc.presentationMeta?.slideTransitions}
        decorTheme={activeDoc.presentationMeta?.decorTheme}
        slideDecorThemes={activeDoc.presentationMeta?.slideDecorThemes}
        slideSubtitles={activeDoc.presentationMeta?.slideSubtitles}
        initialSlideIndex={activeSlideIndex}
        onUpdateSlideSubtitles={handleUpdateSlideSubtitles}
        spotifyOpen={spotifyOpen}
        onToggleSpotify={() => {
          if (spotifyOpen && !spotifyMinimized) {
            setSpotifyOpen(false);
          } else {
            setSpotifyOpen(true);
            setSpotifyMinimized(false);
          }
        }}
        zoomPipEnabled={zoomPipEnabled}
        onToggleZoomPip={setZoomPipEnabled}
        onOpenZoomModal={() => {
          setZoomMinimized(false);
          setZoomModalOpen(true);
        }}
        onClose={() => setSlideshowOpen(false)}
      />

      <ZoomMeetingModal
        isOpen={zoomModalOpen}
        minimized={zoomMinimized}
        bottomOffsetPx={spotifyOpen && spotifyMinimized ? 194 : 36}
        docTitle={activeDoc.title}
        isPresentation={activeDoc.docKind === 'presentation'}
        pipCameraEnabled={zoomPipEnabled}
        onToggleMinimize={() => setZoomMinimized((v) => !v)}
        onTogglePipCamera={setZoomPipEnabled}
        onStartSlidePlayForZoom={() => {
          setZoomMinimized(true);
          setSlideshowOpen(true);
        }}
        onClose={() => setZoomModalOpen(false)}
        notify={notify}
        initialJoinCode={zoomInitialCode}
      />

      <SpotifyMusicWidget
        isOpen={spotifyOpen}
        minimized={spotifyMinimized}
        onToggleMinimize={() => setSpotifyMinimized((m) => !m)}
        onClose={() => setSpotifyOpen(false)}
        notify={notify}
      />

      <NewBlankChooserModal
        isOpen={newBlankChooserOpen}
        onClose={() => setNewBlankChooserOpen(false)}
        onChoose={handleCreateFormat}
      />

      {/* Subtle Bottom Toast */}
      {toast && (
        <div className="no-print fixed bottom-9 left-1/2 z-50 -translate-x-1/2 rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] px-3.5 py-1.5 text-[11.5px] font-medium text-[var(--ide-text)] shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
