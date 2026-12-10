import React, { useEffect, useRef, useState } from 'react';
import type { Editor } from '@tiptap/react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  ClipboardList,
  Globe,
  MessageSquare,
  Moon,
  Music2,
  Search,
  Star,
  Sun,
  UserPlus,
  Video,
} from 'lucide-react';
import type { DocumentRecord, EditorMode } from '../types/document';

export interface HeaderActionHandlers {
  onNewBlank: () => void;
  onOpenTemplates: () => void;
  onOpenWelcomeTab: () => void;
  onCloseActiveTab: () => void;
  onImportFile: () => void;
  onMakeCopy: () => void;
  onSaveSnapshot: () => void;
  onMoveToTrash: () => void;
  onDownloadDocx: () => void;
  onDownloadPptx: () => void;
  onDownloadCsv: () => void;
  onDownloadPdf: () => void;
  onDownloadMarkdown: () => void;
  onDownloadHtml: () => void;
  onDownloadText: () => void;
  onDownloadJson: () => void;
  onOpenPageSetup: () => void;
  onOpenHeaderFooter: () => void;
  onPrint: () => void;
  onOpenFindReplace: (withReplace: boolean) => void;
  onOpenCommandPalette: (initialPrefix?: '' | '>' | '@') => void;
  onPastePlainText: () => void;
  onCopyRichText: () => void;
  onTogglePageless: () => void;
  onToggleRuler: () => void;
  onToggleOutline: () => void;
  onToggleFocusMode: () => void;
  onToggleBottomPanel: () => void;
  onToggleRightPanel: (tab?: 'inspector' | 'comments' | 'activity') => void;
  onToggleDarkPaper: () => void;
  onSetZoom: (zoom: number) => void;
  onOpenImageDialog: () => void;
  onOpenLinkDialog: () => void;
  onOpenTableDialog: () => void;
  onInsertTable: (rows: number, cols: number, withHeaderRow?: boolean) => void;
  onUndo?: () => void;
  onRedo?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
  onInsertDateChip: () => void;
  onInsertToc: () => void;
  onInsertCallout: (variant: 'info' | 'tip' | 'warning' | 'note') => void;
  onOpenSpecialChars: () => void;
  onOpenWordCount: () => void;
  onToggleSpellcheck: () => void;
  onOpenShortcuts: () => void;
  onAddCommentFromSelection: () => void;
  onActivateHeaderFooter?: (pos: 'header' | 'footer') => void;
  onChangeColumns?: (cols: 1 | 2 | 3) => void;
  onTransformCase?: (mode: 'upper' | 'lower' | 'title') => void;
  onToggleVoiceTyping?: () => void;
  onSheetStyle?: (patch: Record<string, unknown>) => void;
  onSheetFormula?: (fn: 'SUM' | 'AVERAGE' | 'COUNT' | 'MIN' | 'MAX') => void;
  onSheetSort?: (dir: 'asc' | 'desc') => void;
  onSheetAddRows?: (n: number) => void;
  onSheetAddCol?: () => void;
  onSheetFreezeRow?: () => void;
  onSheetClearStyles?: () => void;
  onPptAddSlide?: () => void;
  onPptDuplicateSlide?: () => void;
  onPptApplyLayout?: (layout: 'blank' | 'title' | 'title-bullets' | 'two-card') => void;
  onPptStartSlideshow?: () => void;
  onPptAspectRatio?: (ratio: '16:9' | '4:3') => void;
  onPptTransition?: (tr: 'none' | 'fade' | 'slide') => void;
}

interface IdeTitleBarProps {
  doc: DocumentRecord;
  isWelcomeActive: boolean;
  editor: Editor | null;
  mode: EditorMode;
  sharedAccessLock: 'viewing' | 'commenting' | null;
  onToggleStar: () => void;
  saveState: 'saved' | 'saving';
  showLeftSidebar: boolean;
  onToggleLeftSidebar: () => void;
  showBottomPanel: boolean;
  onToggleBottomPanel: () => void;
  rightPanel: 'inspector' | 'comments' | 'activity' | null;
  onToggleRightPanel: (panel: 'inspector' | 'comments' | 'activity') => void;
  onOpenCollaborate: () => void;
  ideTheme: 'dark' | 'light';
  onToggleIdeTheme: () => void;
  darkPaper: boolean;
  showRuler: boolean;
  spellcheck: boolean;
  focusMode: boolean;
  canGoBack: boolean;
  canGoForward: boolean;
  onGoBack: () => void;
  onGoForward: () => void;
  sharedSessionBanner?: { active: boolean; onSaveCopy: () => void };
  spotifyActive?: boolean;
  zoomPipActive?: boolean;
  onToggleSpotify?: () => void;
  onOpenZoom?: () => void;
  actions: HeaderActionHandlers;
}

interface MenuItem {
  label?: string;
  shortcut?: string;
  divider?: boolean;
  disabled?: boolean;
  checked?: boolean;
  onClick?: () => void;
  children?: MenuItem[];
}

export const IdeTitleBar: React.FC<IdeTitleBarProps> = ({
  doc,
  isWelcomeActive,
  editor,
  mode,
  sharedAccessLock,
  onToggleStar,
  saveState,
  showLeftSidebar,
  showBottomPanel,
  rightPanel,
  onToggleRightPanel,
  onOpenCollaborate,
  ideTheme,
  onToggleIdeTheme,
  darkPaper,
  showRuler,
  spellcheck,
  focusMode,
  canGoBack,
  canGoForward,
  onGoBack,
  onGoForward,
  sharedSessionBanner,
  spotifyActive = false,
  zoomPipActive = false,
  onToggleSpotify,
  onOpenZoom,
  actions,
}) => {
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [hoveredSubmenu, setHoveredSubmenu] = useState<string | null>(null);

  const menuBarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (menuBarRef.current && !menuBarRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
        setHoveredSubmenu(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenu(null);
        setHoveredSubmenu(null);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const canEdit = mode === 'editing' && !isWelcomeActive;
  const canDownload = !sharedAccessLock || doc.share.allowDownload;
  const collaboratorCount = doc.share.collaborators.length;
  const openCommentsCount = doc.comments.filter((c) => !c.resolved).length;

  const docKind = doc.docKind || 'document';
  const isSheetDoc = !isWelcomeActive && docKind === 'spreadsheet';
  const isPptDoc = !isWelcomeActive && docKind === 'presentation';

  const fileMenu: MenuItem[] = [
    { label: 'New / Create Format…', shortcut: 'Ctrl+P', onClick: () => actions.onOpenCommandPalette('') },
    { label: 'New Blank Document', shortcut: 'Ctrl+Alt+N', onClick: actions.onNewBlank },
    { label: 'New from Template / AI…', onClick: actions.onOpenTemplates },
    { label: 'Open Welcome Start Page', onClick: actions.onOpenWelcomeTab },
    { label: 'Open / Import File…', shortcut: '.docx, .md, .txt', onClick: actions.onImportFile },
    { divider: true },
    { label: 'Close Active Tab', shortcut: 'Alt+W', onClick: actions.onCloseActiveTab },
    { label: 'Make a Copy', disabled: !canDownload || isWelcomeActive, onClick: actions.onMakeCopy },
    { label: 'Invite Collaborators…', disabled: Boolean(sharedAccessLock) || isWelcomeActive, onClick: onOpenCollaborate },
    {
      label: 'Export / Download',
      disabled: !canDownload || isWelcomeActive,
      children: isSheetDoc
        ? [
            { label: 'Spreadsheet CSV (.csv)', onClick: actions.onDownloadCsv },
            { label: 'PDF Document (.pdf)', onClick: actions.onDownloadPdf },
            { label: 'Microsoft Word (.docx)', onClick: actions.onDownloadDocx },
            { label: 'Document Backup (.json)', onClick: actions.onDownloadJson },
          ]
        : isPptDoc
        ? [
            { label: 'PowerPoint Slides (.pptx)', onClick: actions.onDownloadPptx },
            { label: 'PDF Slides (.pdf)', onClick: actions.onDownloadPdf },
            { label: 'Document Backup (.json)', onClick: actions.onDownloadJson },
          ]
        : [
            { label: 'Microsoft Word (.docx)', onClick: actions.onDownloadDocx },
            { label: 'PDF Document (.pdf)', onClick: actions.onDownloadPdf },
            { label: 'Markdown (.md)', onClick: actions.onDownloadMarkdown },
            { label: 'Web Page (.html)', onClick: actions.onDownloadHtml },
            { label: 'Plain Text (.txt)', onClick: actions.onDownloadText },
            { label: 'Document Backup (.json)', onClick: actions.onDownloadJson },
          ],
    },
    { divider: true },
    { label: 'Simpan versi (Riwayat)', shortcut: 'Ctrl+S', disabled: !canEdit, onClick: actions.onSaveSnapshot },
    { label: 'Riwayat aktivitas edit', disabled: isWelcomeActive, onClick: () => onToggleRightPanel('activity') },
    { label: 'Pindahkan ke sampah', disabled: Boolean(sharedAccessLock) || isWelcomeActive, onClick: actions.onMoveToTrash },
    ...(!isSheetDoc && !isPptDoc
      ? [
          { divider: true } as MenuItem,
          { label: 'Penataan halaman (Page Setup)…', disabled: !canEdit, onClick: actions.onOpenPageSetup },
          { label: 'Header & footer…', disabled: !canEdit, onClick: actions.onOpenHeaderFooter },
        ]
      : []),
    { divider: true },
    { label: isPptDoc ? 'Cetak Slide' : isSheetDoc ? 'Cetak Spreadsheet' : 'Cetak Dokumen', disabled: !canDownload || isWelcomeActive, onClick: actions.onPrint },
  ];
  const editMenu: MenuItem[] = [
    {
      label: 'Undo',
      shortcut: 'Ctrl+Z',
      disabled: !canEdit || !(actions.canUndo ?? editor?.can().undo()),
      onClick: () => (actions.onUndo ? actions.onUndo() : editor?.chain().focus().undo().run()),
    },
    {
      label: 'Redo',
      shortcut: 'Ctrl+Y',
      disabled: !canEdit || !(actions.canRedo ?? editor?.can().redo()),
      onClick: () => (actions.onRedo ? actions.onRedo() : editor?.chain().focus().redo().run()),
    },
    { divider: true },
    ...(!isSheetDoc
      ? [
          { label: 'Copy as Rich Text', disabled: !canDownload || isWelcomeActive, onClick: actions.onCopyRichText },
          { label: 'Paste as Plain Text', disabled: !canEdit, onClick: actions.onPastePlainText },
          { label: 'Select All', shortcut: 'Ctrl+A', disabled: isWelcomeActive, onClick: () => editor?.chain().focus().selectAll().run() },
          { divider: true } as MenuItem,
        ]
      : []),
    { label: 'Find…', shortcut: 'Ctrl+F', disabled: isWelcomeActive, onClick: () => actions.onOpenFindReplace(false) },
    ...(!isSheetDoc
      ? [{ label: 'Find and Replace…', shortcut: 'Ctrl+H', disabled: !canEdit, onClick: () => actions.onOpenFindReplace(true) }]
      : []),
  ];

  const viewMenu: MenuItem[] = [
    ...(!isSheetDoc && !isPptDoc
      ? [
          {
            label: 'Tata letak cetak (Kanvas)',
            checked: !doc.pageSetup.pageless,
            disabled: !canEdit,
            onClick: () => doc.pageSetup.pageless && actions.onTogglePageless(),
          },
          {
            label: 'Mode tanpa halaman (Pageless)',
            checked: doc.pageSetup.pageless,
            disabled: !canEdit,
            onClick: () => !doc.pageSetup.pageless && actions.onTogglePageless(),
          },
          { label: 'Tampilkan penggaris (Ruler)', checked: showRuler, onClick: actions.onToggleRuler },
          { label: 'Tampilkan kerangka dokumen', checked: showLeftSidebar, onClick: actions.onToggleOutline },
          { divider: true } as MenuItem,
          { label: 'Layar penuh (Mode fokus)', checked: focusMode, onClick: actions.onToggleFocusMode },
          { label: 'Kertas mode gelap (Layar saja)', checked: darkPaper, onClick: actions.onToggleDarkPaper },
          { label: ideTheme === 'dark' ? 'Tema Terang (Light)' : 'Tema Gelap (Dark)', onClick: onToggleIdeTheme },
          { divider: true } as MenuItem,
          {
            label: 'Panel Tambahan',
            children: [
              { label: 'Inspektur Halaman', checked: rightPanel === 'inspector', onClick: () => onToggleRightPanel('inspector') },
              ...(isPptDoc && !isWelcomeActive
                ? [{ label: 'Panel Daftar Slide', shortcut: 'Ctrl+J', checked: showBottomPanel, onClick: actions.onToggleBottomPanel }]
                : []),
              { label: 'Pusat Perintah…', shortcut: 'Ctrl+P', onClick: () => actions.onOpenCommandPalette('') },
            ],
          },
        ]
      : [
          { label: 'Command Center (Create / Open)…', shortcut: 'Ctrl+P', onClick: () => actions.onOpenCommandPalette('') },
          { label: 'Command Palette…', shortcut: 'Ctrl+Shift+P', onClick: () => actions.onOpenCommandPalette('>') },
          ...(!isSheetDoc
            ? [{ label: 'Jump to Heading…', shortcut: '@', disabled: isWelcomeActive, onClick: () => actions.onOpenCommandPalette('@') }]
            : []),
      { divider: true },
      { label: 'Primary Sidebar', shortcut: 'Ctrl+Shift+B', checked: showLeftSidebar, onClick: actions.onToggleOutline },
      { label: 'Secondary Inspector', checked: rightPanel !== null, onClick: () => actions.onToggleRightPanel('inspector') },
      ...(isPptDoc && !isWelcomeActive
        ? [{ label: 'Panel Daftar Slide', shortcut: 'Ctrl+J', checked: showBottomPanel, onClick: actions.onToggleBottomPanel }]
        : []),

    ...(isSheetDoc
      ? [
          { divider: true } as MenuItem,
          { label: 'Bekukan Baris 1 (Freeze)', checked: doc.spreadsheet?.frozenRows === 1, disabled: !canEdit, onClick: () => actions.onSheetFreezeRow?.() },
        ]
      : []),
    ...(isPptDoc
      ? [
          { divider: true } as MenuItem,
          { label: 'Mulai Slideshow (F5)', disabled: isWelcomeActive, onClick: () => actions.onPptStartSlideshow?.() },
        ]
      : []),
    { divider: true },
    { label: 'Zen / Focus Mode', checked: focusMode, onClick: actions.onToggleFocusMode },
          { divider: true } as MenuItem,
          { label: ideTheme === 'dark' ? 'Switch to Light Workbench' : 'Switch to Dark Workbench', onClick: onToggleIdeTheme },
          { label: 'Night Paper Canvas (Screen only)', checked: darkPaper, onClick: actions.onToggleDarkPaper },
        ]),
    {
      label: 'Zoom',
      children: [75, 90, 100, 125, 150].map((z) => ({
        label: `${z}%`,
        onClick: () => actions.onSetZoom(z),
      })),
    },
  ];

  const helpMenu: MenuItem[] = [
    { label: 'Welcome Start Page', onClick: actions.onOpenWelcomeTab },
    { label: 'Command Center…', shortcut: 'Ctrl+P', onClick: () => actions.onOpenCommandPalette('') },
    { label: 'Keyboard Shortcuts', shortcut: 'Ctrl+/', onClick: actions.onOpenShortcuts },
    { label: 'Templates Gallery', onClick: actions.onOpenTemplates },
  ];

  const menus: Record<string, MenuItem[]> = isSheetDoc
    ? {
        File: fileMenu,
        Edit: editMenu,
        View: viewMenu,
        Insert: [
          { label: 'Tambah 100 Baris (+ Rows)', disabled: !canEdit, onClick: () => actions.onSheetAddRows?.(100) },
          { label: 'Tambah Kolom Baru (+ Col)', disabled: !canEdit, onClick: () => actions.onSheetAddCol?.() },
          { divider: true },
          {
            label: 'Fungsi Rumus',
            disabled: !canEdit,
            children: (['SUM', 'AVERAGE', 'COUNT', 'MIN', 'MAX'] as const).map((fn) => ({
              label: `=${fn}(…)`,
              onClick: () => actions.onSheetFormula?.(fn),
            })),
          },
        ],
        Format: [
          {
            label: 'Format Angka',
            disabled: !canEdit,
            children: [
              { label: 'Otomatis (General)', onClick: () => actions.onSheetStyle?.({ numFormat: 'general' }) },
              { label: 'Mata Uang (Rp)', onClick: () => actions.onSheetStyle?.({ numFormat: 'currency' }) },
              { label: 'Persen (%)', onClick: () => actions.onSheetStyle?.({ numFormat: 'percent' }) },
              { label: 'Desimal (0.00)', onClick: () => actions.onSheetStyle?.({ numFormat: 'number' }) },
            ],
          },
          { divider: true },
          { label: 'Bold Sel', onClick: () => actions.onSheetStyle?.({ bold: true }), disabled: !canEdit },
          { label: 'Italic Sel', onClick: () => actions.onSheetStyle?.({ italic: true }), disabled: !canEdit },
          { label: 'Underline Sel', onClick: () => actions.onSheetStyle?.({ underline: true }), disabled: !canEdit },
          { divider: true },
          {
            label: 'Perataan Sel',
            disabled: !canEdit,
            children: [
              { label: 'Rata Kiri', onClick: () => actions.onSheetStyle?.({ align: 'left' }) },
              { label: 'Rata Tengah', onClick: () => actions.onSheetStyle?.({ align: 'center' }) },
              { label: 'Rata Kanan', onClick: () => actions.onSheetStyle?.({ align: 'right' }) },
            ],
          },
          { divider: true },
          { label: 'Bersihkan Gaya Sel', disabled: !canEdit, onClick: () => actions.onSheetClearStyles?.() },
        ],
        Data: [
          { label: 'Urutkan Kolom A → Z', disabled: !canEdit, onClick: () => actions.onSheetSort?.('asc') },
          { label: 'Urutkan Kolom Z → A', disabled: !canEdit, onClick: () => actions.onSheetSort?.('desc') },
          { divider: true },
          { label: 'Bekukan Baris 1', checked: doc.spreadsheet?.frozenRows === 1, disabled: !canEdit, onClick: () => actions.onSheetFreezeRow?.() },
        ],
        Tools: [
          { label: 'Sheet Inspector', onClick: () => onToggleRightPanel('inspector') },
          { label: 'Review Comments', onClick: () => onToggleRightPanel('comments') },
          { label: 'Berikan Tugas', onClick: () => onToggleRightPanel('activity') },
        ],
        Help: helpMenu,
      }
    : isPptDoc
    ? {
        File: fileMenu,
        Edit: editMenu,
        View: viewMenu,
        Insert: [
          { label: 'Slide Baru', shortcut: 'Ctrl+Enter', disabled: !canEdit, onClick: () => actions.onPptAddSlide?.() },
          { divider: true },
          { label: 'Gambar…', disabled: !canEdit, onClick: actions.onOpenImageDialog },
          { label: 'Tabel…', disabled: !canEdit, onClick: actions.onOpenTableDialog },
          { label: 'Tautan…', shortcut: 'Ctrl+K', disabled: !canEdit, onClick: actions.onOpenLinkDialog },
          { label: 'Kartu Sorotan / Kotak Teks', disabled: !canEdit, onClick: () => actions.onInsertCallout('info') },
          { label: 'Simbol Khusus…', disabled: !canEdit, onClick: actions.onOpenSpecialChars },
        ],
        Format: [
          {
            label: 'Teks Slide',
            disabled: !canEdit,
            children: [
              { label: 'Bold', shortcut: 'Ctrl+B', onClick: () => editor?.chain().focus().toggleBold().run() },
              { label: 'Italic', shortcut: 'Ctrl+I', onClick: () => editor?.chain().focus().toggleItalic().run() },
              { label: 'Underline', shortcut: 'Ctrl+U', onClick: () => editor?.chain().focus().toggleUnderline().run() },
              { label: 'Strikethrough', onClick: () => editor?.chain().focus().toggleStrike().run() },
            ],
          },
          {
            label: 'Daftar & Perataan',
            disabled: !canEdit,
            children: [
              { label: 'Bullet Points', onClick: () => editor?.chain().focus().toggleBulletList().run() },
              { label: 'Numbered List', onClick: () => editor?.chain().focus().toggleOrderedList().run() },
              { divider: true },
              { label: 'Rata Kiri', onClick: () => editor?.chain().focus().setTextAlign('left').run() },
              { label: 'Rata Tengah', onClick: () => editor?.chain().focus().setTextAlign('center').run() },
              { label: 'Rata Kanan', onClick: () => editor?.chain().focus().setTextAlign('right').run() },
            ],
          },
          { divider: true },
          { label: 'Clear Formatting', shortcut: 'Ctrl+\\', disabled: !canEdit, onClick: () => editor?.chain().focus().unsetAllMarks().clearNodes().run() },
        ],
        Slide: [
          { label: 'Mulai Slideshow (F5)', disabled: isWelcomeActive, onClick: () => actions.onPptStartSlideshow?.() },
          { divider: true },
          { label: 'Slide Baru', shortcut: 'Ctrl+Enter', disabled: !canEdit, onClick: () => actions.onPptAddSlide?.() },
          { label: 'Duplikat Slide Terakhir', disabled: !canEdit, onClick: () => actions.onPptDuplicateSlide?.() },
          { divider: true },
          {
            label: 'Terapkan Layout Slide',
            disabled: !canEdit,
            children: [
              { label: 'Polos (Kosong)', onClick: () => actions.onPptApplyLayout?.('blank') },
              { label: 'Judul & Subjudul', onClick: () => actions.onPptApplyLayout?.('title') },
              { label: 'Judul & Daftar Poin', onClick: () => actions.onPptApplyLayout?.('title-bullets') },
              { label: 'Kartu Sorotan', onClick: () => actions.onPptApplyLayout?.('two-card') },
            ],
          },
          {
            label: 'Rasio Slide',
            disabled: !canEdit,
            children: [
              { label: 'Widescreen 16:9', checked: (doc.presentationMeta?.aspectRatio || '16:9') === '16:9', onClick: () => actions.onPptAspectRatio?.('16:9') },
              { label: 'Standard 4:3', checked: doc.presentationMeta?.aspectRatio === '4:3', onClick: () => actions.onPptAspectRatio?.('4:3') },
            ],
          },
          {
            label: 'Transisi Slide',
            disabled: !canEdit,
            children: [
              { label: 'Tanpa Animasi', checked: doc.presentationMeta?.transition === 'none', onClick: () => actions.onPptTransition?.('none') },
              { label: 'Fade', checked: (doc.presentationMeta?.transition || 'fade') === 'fade', onClick: () => actions.onPptTransition?.('fade') },
              { label: 'Slide', checked: doc.presentationMeta?.transition === 'slide', onClick: () => actions.onPptTransition?.('slide') },
            ],
          },
        ],
        Tools: [
          { label: 'Word Count & Slide Stats', shortcut: 'Ctrl+Shift+C', onClick: actions.onOpenWordCount },
          { label: 'Panel Daftar Slide & Generate AI', shortcut: 'Ctrl+J', onClick: actions.onToggleBottomPanel },
          { label: 'Review Comments', onClick: () => onToggleRightPanel('comments') },
          { label: 'Berikan Tugas', onClick: () => onToggleRightPanel('activity') },
        ],
        Help: helpMenu,
      }
    : {
        File: fileMenu,
        Edit: editMenu,
        View: viewMenu,
        Insert: [
          { label: 'Gambar…', disabled: !canEdit, onClick: actions.onOpenImageDialog },
          { label: 'Tabel…', disabled: !canEdit, onClick: actions.onOpenTableDialog },
          { label: 'Link…', shortcut: 'Ctrl+K', disabled: !canEdit, onClick: actions.onOpenLinkDialog },
          { label: 'Komentar', shortcut: 'Ctrl+Alt+M', disabled: mode === 'viewing' || isWelcomeActive, onClick: actions.onAddCommentFromSelection },
          { divider: true },
          {
            label: 'Elemen halaman',
            disabled: !canEdit,
            children: [
              { label: 'Header', onClick: () => actions.onActivateHeaderFooter?.('header') },
              { label: 'Footer', onClick: () => actions.onActivateHeaderFooter?.('footer') },
              { label: 'Nomor halaman (1 / i / I / a / A)…', onClick: actions.onOpenHeaderFooter },
            ],
          },
          {
            label: 'Batas',
            disabled: !canEdit,
            children: [
              { label: 'Batas halaman', shortcut: 'Ctrl+Enter', onClick: () => editor?.chain().focus().setPageBreak('page').run() },
              { label: 'Batas kolom', disabled: (doc.pageSetup.columns || 1) <= 1, onClick: () => editor?.chain().focus().setPageBreak('column').run() },
              { label: 'Batas bagian (halaman berikutnya)', onClick: () => editor?.chain().focus().setPageBreak('section-next').run() },
              { label: 'Batas bagian (bersambung)', onClick: () => editor?.chain().focus().setPageBreak('section-continuous').run() },
            ],
          },
          { label: 'Garis horizontal', disabled: !canEdit, onClick: () => editor?.chain().focus().setHorizontalRule().run() },
          { divider: true },
          { label: 'Daftar isi (Table of Contents)', disabled: !canEdit, onClick: actions.onInsertToc },
          { label: 'Tanggal hari ini', disabled: !canEdit, onClick: actions.onInsertDateChip },
          { label: 'Karakter khusus (Ω)…', disabled: !canEdit, onClick: actions.onOpenSpecialChars },
          { label: 'Kutipan (Blockquote)', disabled: !canEdit, onClick: () => editor?.chain().focus().toggleBlockquote().run() },
          {
            label: 'Kotak catatan / Blok khusus',
            disabled: !canEdit,
            children: [
              { label: 'Kotak Informasi', onClick: () => actions.onInsertCallout('info') },
              { label: 'Kotak Tips', onClick: () => actions.onInsertCallout('tip') },
              { label: 'Kotak Peringatan', onClick: () => actions.onInsertCallout('warning') },
              { label: 'Blok Kode', onClick: () => editor?.chain().focus().toggleCodeBlock().run() },
            ],
          },
        ],
        Format: [
          {
            label: 'Teks',
            disabled: !canEdit,
            children: [
              { label: 'Tebal (Bold)', shortcut: 'Ctrl+B', onClick: () => editor?.chain().focus().toggleBold().run() },
              { label: 'Miring (Italic)', shortcut: 'Ctrl+I', onClick: () => editor?.chain().focus().toggleItalic().run() },
              { label: 'Garis bawah (Underline)', shortcut: 'Ctrl+U', onClick: () => editor?.chain().focus().toggleUnderline().run() },
              { label: 'Coret (Strikethrough)', onClick: () => editor?.chain().focus().toggleStrike().run() },
              { label: 'Superskrip (x²)', onClick: () => editor?.chain().focus().toggleSuperscript().run() },
              { label: 'Subskrip (x₂)', onClick: () => editor?.chain().focus().toggleSubscript().run() },
              { divider: true },
              { label: 'HURUF BESAR (UPPERCASE)', onClick: () => actions.onTransformCase?.('upper') },
              { label: 'huruf kecil (lowercase)', onClick: () => actions.onTransformCase?.('lower') },
              { label: 'Kapital Setiap Kata (Title Case)', onClick: () => actions.onTransformCase?.('title') },
            ],
          },
          {
            label: 'Gaya paragraf',
            disabled: !canEdit,
            children: [
              { label: 'Teks normal', onClick: () => editor?.chain().focus().setParagraph().run() },
              { label: 'Judul (Title)', onClick: () => editor?.chain().focus().setHeading({ level: 1 }).setFontSize('26pt').run() },
              { label: 'Subjudul (Subtitle)', onClick: () => editor?.chain().focus().setParagraph().setFontSize('14pt').run() },
              { label: 'Heading 1', onClick: () => editor?.chain().focus().setHeading({ level: 1 }).run() },
              { label: 'Heading 2', onClick: () => editor?.chain().focus().setHeading({ level: 2 }).run() },
              { label: 'Heading 3', onClick: () => editor?.chain().focus().setHeading({ level: 3 }).run() },
              { label: 'Heading 4', onClick: () => editor?.chain().focus().setHeading({ level: 4 }).run() },
            ],
          },
          {
            label: 'Sejajar & indent',
            disabled: !canEdit,
            children: [
              { label: 'Rata kiri', onClick: () => editor?.chain().focus().setTextAlign('left').run() },
              { label: 'Tengah', onClick: () => editor?.chain().focus().setTextAlign('center').run() },
              { label: 'Rata kanan', onClick: () => editor?.chain().focus().setTextAlign('right').run() },
              { label: 'Rata kiri-kanan (Justify)', onClick: () => editor?.chain().focus().setTextAlign('justify').run() },
              { divider: true },
              { label: 'Tambah indentasi', shortcut: 'Tab', onClick: () => editor?.chain().focus().increaseIndent().run() },
              { label: 'Kurangi indentasi', shortcut: 'Shift+Tab', onClick: () => editor?.chain().focus().decreaseIndent().run() },
            ],
          },
          {
            label: 'Spasi baris & paragraf',
            disabled: !canEdit,
            children: [
              { label: 'Tunggal (1.0)', onClick: () => editor?.chain().focus().setBlockLineHeight('1.0').run() },
              { label: '1.15 (Standar)', onClick: () => editor?.chain().focus().setBlockLineHeight('1.15').run() },
              { label: '1.5', onClick: () => editor?.chain().focus().setBlockLineHeight('1.5').run() },
              { label: 'Ganda (2.0)', onClick: () => editor?.chain().focus().setBlockLineHeight('2.0').run() },
              { divider: true },
              { label: 'Tambah spasi setelah paragraf', onClick: () => editor?.chain().focus().setSpaceAfter('14pt').run() },
              { label: 'Hapus spasi setelah paragraf', onClick: () => editor?.chain().focus().setSpaceAfter('0pt').run() },
            ],
          },
          {
            label: 'Kolom',
            disabled: !canEdit,
            children: ([1, 2, 3] as const).map((cols) => ({
              label: `${cols} Kolom`,
              checked: (doc.pageSetup.columns || 1) === cols,
              onClick: () => actions.onChangeColumns?.(cols),
            })),
          },
          {
            label: 'Daftar & poin',
            disabled: !canEdit,
            children: [
              { label: 'Daftar berbutir', onClick: () => editor?.chain().focus().toggleBulletList().run() },
              { label: 'Daftar bernomor', onClick: () => editor?.chain().focus().toggleOrderedList().run() },
              { label: 'Daftar periksa (Checklist)', onClick: () => editor?.chain().focus().toggleTaskList().run() },
            ],
          },
          { divider: true },
          {
            label: 'Header & footer…',
            disabled: !canEdit,
            onClick: actions.onOpenHeaderFooter,
          },
          {
            label: 'Nomor halaman…',
            disabled: !canEdit,
            onClick: actions.onOpenHeaderFooter,
          },
          { divider: true },
          {
            label: 'Hapus pemformatan',
            shortcut: 'Ctrl+\\',
            disabled: !canEdit,
            onClick: () => editor?.chain().focus().unsetAllMarks().clearNodes().run(),
          },
        ],
        Tools: [
          { label: 'Jumlah kata (Word count)', shortcut: 'Ctrl+Shift+C', onClick: actions.onOpenWordCount },
          { label: 'Pemeriksa ejaan (Spellcheck)', checked: spellcheck, onClick: actions.onToggleSpellcheck },
          { label: 'Dikte suara (Voice typing)', disabled: !canEdit, onClick: () => actions.onToggleVoiceTyping?.() },
          { divider: true },
          { label: 'Komentar dokumen', onClick: () => onToggleRightPanel('comments') },
          { label: 'Riwayat revisi / Aktivitas edit', onClick: () => onToggleRightPanel('activity') },
          { label: 'Penataan halaman & margin…', disabled: !canEdit, onClick: actions.onOpenPageSetup },
        ],
        Help: helpMenu,
      };

  const renderMenuDropdown = (items: MenuItem[], isSub = false) => (
    <div
      className={`min-w-[252px] whitespace-nowrap rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] py-1 shadow-xl ${
        isSub ? 'absolute left-full top-0 -mt-1 ml-0.5' : 'absolute left-0 top-full mt-1'
      } z-50`}
    >
      {items.map((item, idx) => {
        if (item.divider) {
          return <div key={`div-${idx}`} className="my-1 border-t border-[var(--ide-border)]" />;
        }
        const hasChildren = Boolean(item.children && item.children.length > 0);
        return (
          <div
            key={item.label}
            className="relative"
            onMouseEnter={() => !item.disabled && hasChildren && setHoveredSubmenu(item.label || null)}
            onMouseLeave={() => hasChildren && setHoveredSubmenu(null)}
          >
            <button
              type="button"
              disabled={item.disabled}
              onClick={() => {
                if (item.disabled) return;
                if (hasChildren) {
                  setHoveredSubmenu((prev) =>
                    prev === item.label ? null : item.label || null
                  );
                  return;
                }
                item.onClick?.();
                setOpenMenu(null);
                setHoveredSubmenu(null);
              }}
              className={`flex w-full items-center justify-between px-2.5 py-1.5 text-left text-[12px] transition-colors ${
                item.disabled
                  ? 'cursor-not-allowed text-[var(--ide-text-muted)] opacity-45'
                  : 'text-[var(--ide-text)] hover:bg-[var(--ide-accent)] hover:text-[var(--ide-accent-fg)]'
              }`}
            >
              <span className="flex items-center gap-2">
                <span className="inline-flex w-3.5 items-center justify-center">
                  {item.checked && <Check className="h-3.5 w-3.5" />}
                </span>
                <span>{item.label}</span>
              </span>
              {hasChildren ? (
                <ChevronRight className="h-3.5 w-3.5 opacity-60" />
              ) : item.shortcut ? (
                <span className="ml-5 font-mono text-[10.5px] opacity-65">{item.shortcut}</span>
              ) : null}
            </button>
            {!item.disabled &&
              hasChildren &&
              hoveredSubmenu === item.label &&
              item.children &&
              renderMenuDropdown(item.children, true)}
          </div>
        );
      })}
    </div>
  );

  const iconBtnCls = (active = false) =>
    `relative inline-flex h-6 w-6 items-center justify-center rounded transition-colors ${
      active
        ? 'bg-[var(--ide-bg-active)] text-[var(--ide-accent)]'
        : 'text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]'
    }`;

  return (
    <header className="no-print relative z-40 select-none border-b border-[var(--ide-border)] bg-[var(--ide-bg-shell)]">
      {sharedSessionBanner?.active && (
        <div className="flex items-center justify-between border-b border-[var(--ide-border)] bg-[var(--ide-bg-active)] px-3 py-1 text-[11.5px] text-[var(--ide-text)]">
          <div className="flex items-center gap-2">
            <Globe className="h-3.5 w-3.5 text-[var(--ide-accent)]" />
            <span>
              Collaboration link ({mode === 'viewing' ? 'Read-only access' : 'Edit access'})
            </span>
          </div>
          {canDownload && (
            <button
              type="button"
              onClick={sharedSessionBanner.onSaveCopy}
              className="rounded bg-[var(--ide-accent)] px-2.5 py-0.5 text-[11px] font-medium text-white hover:bg-[var(--ide-accent-hover)]"
            >
              Save copy to Workspace
            </button>
          )}
        </div>
      )}

      {!focusMode && (
        <div className="flex h-9 items-center justify-between gap-2 px-2.5">
          {/* Left: Architectural Logo + Menu Bar */}
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={actions.onOpenWelcomeTab}
              title="Cakrawala — Open Welcome Tab"
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-[var(--ide-accent)] transition hover:bg-[var(--ide-bg-hover)]"
            >
              <svg
                viewBox="0 0 20 20"
                fill="none"
                className="h-4 w-4"
                aria-hidden="true"
              >
                <rect
                  x="3"
                  y="2.5"
                  width="11"
                  height="15"
                  rx="2"
                  stroke="currentColor"
                  strokeWidth="1.6"
                />
                <path
                  d="M6.5 7H10.5M6.5 10H10.5M6.5 13H9"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
                <path
                  d="M15.5 6.5L17.5 10L15.5 13.5"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>

            <nav ref={menuBarRef} className="hidden items-center gap-0.5 md:flex">
              {Object.keys(menus).map((menuName) => {
                const isOpen = openMenu === menuName;
                return (
                  <div key={menuName} className="relative">
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenu(isOpen ? null : menuName);
                        setHoveredSubmenu(null);
                      }}
                      onMouseEnter={() => {
                        if (openMenu && openMenu !== menuName) {
                          setOpenMenu(menuName);
                          setHoveredSubmenu(null);
                        }
                      }}
                      className={`whitespace-nowrap rounded px-2 py-0.5 text-[12px] transition-colors ${
                        isOpen
                          ? 'bg-[var(--ide-bg-hover)] text-[var(--ide-text)]'
                          : 'text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]'
                      }`}
                    >
                      {menuName}
                    </button>
                    {isOpen && renderMenuDropdown(menus[menuName])}
                  </div>
                );
              })}
            </nav>
          </div>

          {/* Center: VS Code Command Center + History Navigation */}
          <div className="flex min-w-0 flex-1 items-center justify-center gap-1.5 px-2">
            <div className="hidden items-center gap-0.5 sm:flex">
              <button
                type="button"
                disabled={!canGoBack}
                onClick={onGoBack}
                title="Go Back in Tab History"
                className="inline-flex h-6 w-6 items-center justify-center rounded text-[var(--ide-text-secondary)] transition hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)] disabled:opacity-30 disabled:hover:bg-transparent"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={!canGoForward}
                onClick={onGoForward}
                title="Go Forward in Tab History"
                className="inline-flex h-6 w-6 items-center justify-center rounded text-[var(--ide-text-secondary)] transition hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)] disabled:opacity-30 disabled:hover:bg-transparent"
              >
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => actions.onOpenCommandPalette('')}
              title="Command Center — Create PowerPoint, Word, Sheet or open docs (Ctrl+P)"
              className="flex h-[24px] w-full max-w-[400px] items-center justify-between gap-2 rounded-[5px] border border-[var(--ide-border-strong)] bg-[var(--ide-bg-input)] px-2.5 text-[11.5px] text-[var(--ide-text-secondary)] transition hover:border-[var(--ide-accent)]/60 hover:text-[var(--ide-text)]"
            >
              <span className="flex min-w-0 items-center gap-1.5">
                <Search className="h-3 w-3 shrink-0 text-[var(--ide-accent)]" />
                <span className="truncate font-medium text-[var(--ide-text)]">
                  Cari...
                </span>
              </span>
              <span className="hidden shrink-0 items-center gap-1 font-mono text-[10px] text-[var(--ide-text-muted)] lg:inline-flex">
                <span>{saveState === 'saving' ? 'Saving…' : 'Saved'}</span>
                <span className="opacity-50">·</span>
                <kbd className="rounded border border-[var(--ide-kbd-border)] bg-[var(--ide-kbd-bg)] px-1 py-0 text-[9.5px]">
                  Ctrl+P
                </kbd>
              </span>
            </button>
          </div>

          {/* Right: Workbench Toggles + Comments/Timeline + Theme + Mode + Collaborate */}
          <div className="flex shrink-0 items-center gap-1">
            {!isWelcomeActive && (
              <>
                <button
                  type="button"
                  disabled={Boolean(sharedAccessLock)}
                  onClick={onToggleStar}
                  title={doc.starred ? 'Remove star' : 'Star document'}
                  aria-label="Star document"
                  className={iconBtnCls(false)}
                >
                  <Star
                    className={`h-3.5 w-3.5 ${
                      doc.starred ? 'fill-amber-400 text-amber-400' : ''
                    }`}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => onToggleRightPanel('comments')}
                  title="Review Comments"
                  className={iconBtnCls(rightPanel === 'comments')}
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  {openCommentsCount > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 inline-flex h-3 min-w-[12px] items-center justify-center rounded-full bg-amber-500 px-0.5 text-[8.5px] font-bold text-slate-950">
                      {openCommentsCount}
                    </span>
                  )}
                </button>
              </>
            )}

            <div className="mx-0.5 hidden h-3.5 w-px bg-[var(--ide-border)] sm:block" />

            <button
              type="button"
              onClick={onToggleIdeTheme}
              title={ideTheme === 'dark' ? 'Switch to Light Workbench' : 'Switch to Dark Workbench'}
              className={iconBtnCls(false)}
            >
              {ideTheme === 'dark' ? (
                <Sun className="h-3.5 w-3.5 text-amber-400" />
              ) : (
                <Moon className="h-3.5 w-3.5" />
              )}
            </button>

            {onToggleSpotify && (
              <button
                type="button"
                data-testid="topbar-spotify-btn"
                onClick={onToggleSpotify}
                title="Musik Spotify (Mini-Player)"
                className={iconBtnCls(spotifyActive)}
              >
                <Music2 className={`h-3.5 w-3.5 ${spotifyActive ? 'text-emerald-400' : ''}`} />
                {spotifyActive && (
                  <span className="absolute right-0.5 top-0.5 h-1.5 w-1.5 rounded-full bg-emerald-400" />
                )}
              </button>
            )}

            {onOpenZoom && (
              <button
                type="button"
                data-testid="topbar-zoom-btn"
                onClick={onOpenZoom}
                title="Zoom Meeting & Kamera Presentasi"
                className={iconBtnCls(zoomPipActive)}
              >
                <Video className={`h-3.5 w-3.5 ${zoomPipActive ? 'text-[#2D8CFF]' : ''}`} />
                {zoomPipActive && (
                  <span className="absolute right-0.5 top-0.5 h-1.5 w-1.5 rounded-full bg-[#2D8CFF]" />
                )}
              </button>
            )}

            <div className="mx-0.5 h-3.5 w-px bg-[var(--ide-border)]" />

            {/* Tugas Button -> Opens Docked Right Panel for Task Assignment */}
            <button
              type="button"
              disabled={isWelcomeActive}
              data-testid="tugas-toggle-btn"
              onClick={() => !isWelcomeActive && onToggleRightPanel('activity')}
              title="Berikan Tugas (kepada anggota Collaboration)"
              aria-expanded={rightPanel === 'activity'}
              className={`inline-flex h-6 items-center gap-1.5 rounded border px-2 text-[11px] font-medium transition disabled:opacity-40 ${
                rightPanel === 'activity'
                  ? 'border-[var(--ide-accent)] bg-[var(--ide-bg-active)] text-[var(--ide-text)]'
                  : 'border-[var(--ide-border)] bg-[var(--ide-bg-sidebar)] text-[var(--ide-text)] hover:border-[var(--ide-border-strong)]'
              }`}
            >
              <ClipboardList className="h-3 w-3 text-[var(--ide-accent)]" />
              <span className="hidden sm:inline">Tugas</span>
              {!isWelcomeActive && (doc.tasks?.filter((t) => !t.completed).length || 0) > 0 && (
                <span className="rounded-full bg-[var(--ide-bg-active)] px-1 font-mono text-[9.5px] font-semibold text-[var(--ide-accent)]">
                  {doc.tasks!.filter((t) => !t.completed).length}
                </span>
              )}
            </button>

            {!sharedAccessLock && (
              <button
                type="button"
                onClick={() => {
                  setOpenMenu(null);
                  onOpenCollaborate();
                }}
                title="Invite team collaborators to edit, review, or view"
                className="inline-flex h-6 items-center gap-1.5 rounded bg-[var(--ide-accent)] px-2.5 text-[11px] font-semibold text-white transition hover:bg-[var(--ide-accent-hover)]"
              >
                <UserPlus className="h-3 w-3" />
                <span>Collaborate</span>
                {collaboratorCount > 1 && (
                  <span className="rounded-full bg-white/20 px-1 font-mono text-[9.5px]">
                    {collaboratorCount}
                  </span>
                )}
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
