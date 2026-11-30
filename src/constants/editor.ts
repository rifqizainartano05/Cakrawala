import type {
  HeaderFooterConfig,
  MarginPreset,
  MarginsConfig,
  PageNumberFormat,
  PageSetup,
  PaperSize,
} from '../types/document';

export interface FontFamilyOption {
  label: string;
  value: string;
  category: 'Sans' | 'Serif' | 'Mono' | 'Display';
}

export const FONT_FAMILIES: FontFamilyOption[] = [
  // Sans-Serif
  { label: 'Inter', value: 'Inter, -apple-system, BlinkMacSystemFont, sans-serif', category: 'Sans' },
  { label: 'Plus Jakarta Sans', value: '"Plus Jakarta Sans", Inter, sans-serif', category: 'Sans' },
  { label: 'Roboto', value: 'Roboto, Arial, sans-serif', category: 'Sans' },
  { label: 'Open Sans', value: '"Open Sans", Arial, sans-serif', category: 'Sans' },
  { label: 'Lato', value: 'Lato, Arial, sans-serif', category: 'Sans' },
  { label: 'Montserrat', value: 'Montserrat, Arial, sans-serif', category: 'Sans' },
  { label: 'Poppins', value: 'Poppins, Arial, sans-serif', category: 'Sans' },
  { label: 'Nunito', value: 'Nunito, Arial, sans-serif', category: 'Sans' },
  { label: 'Raleway', value: 'Raleway, Arial, sans-serif', category: 'Sans' },
  { label: 'Ubuntu', value: 'Ubuntu, Arial, sans-serif', category: 'Sans' },
  { label: 'Rubik', value: 'Rubik, Arial, sans-serif', category: 'Sans' },
  { label: 'Quicksand', value: 'Quicksand, Arial, sans-serif', category: 'Sans' },
  { label: 'Kanit', value: 'Kanit, Arial, sans-serif', category: 'Sans' },
  { label: 'Mulish', value: 'Mulish, Arial, sans-serif', category: 'Sans' },
  { label: 'Karla', value: 'Karla, Arial, sans-serif', category: 'Sans' },
  { label: 'Barlow', value: 'Barlow, Arial, sans-serif', category: 'Sans' },
  { label: 'Archivo', value: 'Archivo, Arial, sans-serif', category: 'Sans' },
  { label: 'Fira Sans', value: '"Fira Sans", Arial, sans-serif', category: 'Sans' },
  { label: 'Noto Sans', value: '"Noto Sans", Arial, sans-serif', category: 'Sans' },
  { label: 'PT Sans', value: '"PT Sans", Arial, sans-serif', category: 'Sans' },
  { label: 'Source Sans 3', value: '"Source Sans 3", Arial, sans-serif', category: 'Sans' },
  { label: 'Work Sans', value: '"Work Sans", Arial, sans-serif', category: 'Sans' },
  { label: 'DM Sans', value: '"DM Sans", Arial, sans-serif', category: 'Sans' },
  { label: 'IBM Plex Sans', value: '"IBM Plex Sans", Arial, sans-serif', category: 'Sans' },
  { label: 'Manrope', value: 'Manrope, Arial, sans-serif', category: 'Sans' },
  { label: 'Outfit', value: 'Outfit, Arial, sans-serif', category: 'Sans' },
  { label: 'Comfortaa', value: 'Comfortaa, Arial, sans-serif', category: 'Sans' },
  { label: 'Arial', value: 'Arial, Helvetica, sans-serif', category: 'Sans' },
  { label: 'Helvetica', value: 'Helvetica, Arial, sans-serif', category: 'Sans' },
  { label: 'Calibri', value: 'Calibri, "Segoe UI", Arial, sans-serif', category: 'Sans' },
  { label: 'Segoe UI', value: '"Segoe UI", Tahoma, sans-serif', category: 'Sans' },
  { label: 'Tahoma', value: 'Tahoma, Geneva, sans-serif', category: 'Sans' },
  { label: 'Verdana', value: 'Verdana, Geneva, sans-serif', category: 'Sans' },
  { label: 'Trebuchet MS', value: '"Trebuchet MS", Helvetica, sans-serif', category: 'Sans' },

  // Serif
  { label: 'Source Serif 4', value: '"Source Serif 4", Georgia, serif', category: 'Serif' },
  { label: 'Lora', value: 'Lora, Georgia, serif', category: 'Serif' },
  { label: 'Merriweather', value: 'Merriweather, Georgia, serif', category: 'Serif' },
  { label: 'Playfair Display', value: '"Playfair Display", Georgia, serif', category: 'Serif' },
  { label: 'Noto Serif', value: '"Noto Serif", Georgia, serif', category: 'Serif' },
  { label: 'PT Serif', value: '"PT Serif", Georgia, serif', category: 'Serif' },
  { label: 'Libre Baskerville', value: '"Libre Baskerville", Georgia, serif', category: 'Serif' },
  { label: 'EB Garamond', value: '"EB Garamond", Georgia, serif', category: 'Serif' },
  { label: 'Cormorant Garamond', value: '"Cormorant Garamond", Georgia, serif', category: 'Serif' },
  { label: 'Crimson Pro', value: '"Crimson Pro", Georgia, serif', category: 'Serif' },
  { label: 'Bitter', value: 'Bitter, Georgia, serif', category: 'Serif' },
  { label: 'Arvo', value: 'Arvo, Georgia, serif', category: 'Serif' },
  { label: 'Spectral', value: 'Spectral, Georgia, serif', category: 'Serif' },
  { label: 'Domine', value: 'Domine, Georgia, serif', category: 'Serif' },
  { label: 'Vollkorn', value: 'Vollkorn, Georgia, serif', category: 'Serif' },
  { label: 'Zilla Slab', value: '"Zilla Slab", Georgia, serif', category: 'Serif' },
  { label: 'Roboto Slab', value: '"Roboto Slab", Georgia, serif', category: 'Serif' },
  { label: 'Cinzel', value: 'Cinzel, Georgia, serif', category: 'Serif' },
  { label: 'Georgia', value: 'Georgia, "Times New Roman", serif', category: 'Serif' },
  { label: 'Times New Roman', value: '"Times New Roman", Times, serif', category: 'Serif' },
  { label: 'Cambria', value: 'Cambria, Georgia, serif', category: 'Serif' },
  { label: 'Garamond', value: 'Garamond, "EB Garamond", serif', category: 'Serif' },
  { label: 'Palatino', value: '"Palatino Linotype", Palatino, Georgia, serif', category: 'Serif' },

  // Monospace
  { label: 'JetBrains Mono', value: '"JetBrains Mono", Consolas, monospace', category: 'Mono' },
  { label: 'Fira Code', value: '"Fira Code", Consolas, monospace', category: 'Mono' },
  { label: 'IBM Plex Mono', value: '"IBM Plex Mono", Consolas, monospace', category: 'Mono' },
  { label: 'Source Code Pro', value: '"Source Code Pro", Consolas, monospace', category: 'Mono' },
  { label: 'Roboto Mono', value: '"Roboto Mono", Consolas, monospace', category: 'Mono' },
  { label: 'Space Mono', value: '"Space Mono", Consolas, monospace', category: 'Mono' },
  { label: 'Inconsolata', value: 'Inconsolata, Consolas, monospace', category: 'Mono' },
  { label: 'Consolas', value: 'Consolas, "Courier New", monospace', category: 'Mono' },
  { label: 'Courier New', value: '"Courier New", Courier, monospace', category: 'Mono' },

  // Display & Script
  { label: 'Oswald', value: 'Oswald, Impact, sans-serif', category: 'Display' },
  { label: 'Bebas Neue', value: '"Bebas Neue", Impact, sans-serif', category: 'Display' },
  { label: 'Impact', value: 'Impact, Charcoal, sans-serif', category: 'Display' },
  { label: 'Caveat', value: 'Caveat, cursive', category: 'Display' },
  { label: 'Dancing Script', value: '"Dancing Script", cursive', category: 'Display' },
  { label: 'Pacifico', value: 'Pacifico, cursive', category: 'Display' },
  { label: 'Lobster', value: 'Lobster, cursive', category: 'Display' },
  { label: 'Satisfy', value: 'Satisfy, cursive', category: 'Display' },
  { label: 'Great Vibes', value: '"Great Vibes", cursive', category: 'Display' },
  { label: 'Comic Sans MS', value: '"Comic Sans MS", cursive, sans-serif', category: 'Display' },
];

export const FONT_SIZES = [8, 9, 10, 11, 12, 13, 14, 16, 18, 20, 24, 28, 32, 36, 48, 64, 72];

export const LINE_HEIGHTS = [
  { label: 'Single (1.0)', value: '1.0' },
  { label: '1.15', value: '1.15' },
  { label: '1.5', value: '1.5' },
  { label: 'Relaxed (1.75)', value: '1.75' },
  { label: 'Double (2.0)', value: '2.0' },
];

export const TEXT_COLOR_SWATCHES = [
  '#111827', '#374151', '#4B5563', '#6B7280', '#9CA3AF', '#FFFFFF',
  '#991B1B', '#DC2626', '#EA580C', '#D97706', '#65A30D', '#059669',
  '#0D9488', '#0284C7', '#2563EB', '#1D4ED8', '#4F46E5', '#7C3AED',
  '#9333EA', '#BE185D', '#78350F', '#1E293B', '#0F766E', '#1E3A8A',
];

export const HIGHLIGHT_COLOR_SWATCHES = [
  { label: 'Yellow', value: '#FEF08A' },
  { label: 'Amber', value: '#FDE68A' },
  { label: 'Lime', value: '#D9F99D' },
  { label: 'Mint', value: '#A7F3D0' },
  { label: 'Sky', value: '#BAE6FD' },
  { label: 'Blue', value: '#BFDBFE' },
  { label: 'Lavender', value: '#DDD6FE' },
  { label: 'Rose', value: '#FECDD3' },
  { label: 'Peach', value: '#FED7AA' },
  { label: 'Slate', value: '#E2E8F0' },
];

export const CELL_BG_SWATCHES = [
  { label: 'None', value: '' },
  { label: 'Subtle Gray', value: '#F3F4F6' },
  { label: 'Slate Header', value: '#E2E8F0' },
  { label: 'Blue Tint', value: '#EFF6FF' },
  { label: 'Green Tint', value: '#ECFDF5' },
  { label: 'Amber Tint', value: '#FFFBEB' },
  { label: 'Red Tint', value: '#FEF2F2' },
];

export interface PaperDimensionInfo {
  label: string;
  sublabel: string;
  category: 'Standard' | 'ISO Series' | 'Publishing' | 'Envelopes';
  widthIn: number;
  heightIn: number;
  widthPx: number;
  heightPx: number;
}

export const PAPER_DIMENSIONS: Record<PaperSize, PaperDimensionInfo> = {
  a4: {
    label: 'A4',
    sublabel: '210 × 297 mm',
    category: 'Standard',
    widthIn: 8.27,
    heightIn: 11.69,
    widthPx: 794,
    heightPx: 1123,
  },
  f4: {
    label: 'F4 / Folio',
    sublabel: '215 × 330 mm',
    category: 'Standard',
    widthIn: 8.46,
    heightIn: 12.99,
    widthPx: 812,
    heightPx: 1247,
  },
  letter: {
    label: 'US Letter',
    sublabel: '8.5 × 11 in',
    category: 'Standard',
    widthIn: 8.5,
    heightIn: 11.0,
    widthPx: 816,
    heightPx: 1056,
  },
  legal: {
    label: 'US Legal',
    sublabel: '8.5 × 14 in',
    category: 'Standard',
    widthIn: 8.5,
    heightIn: 14.0,
    widthPx: 816,
    heightPx: 1344,
  },
  executive: {
    label: 'Executive',
    sublabel: '7.25 × 10.5 in',
    category: 'Standard',
    widthIn: 7.25,
    heightIn: 10.5,
    widthPx: 696,
    heightPx: 1008,
  },
  statement: {
    label: 'Statement',
    sublabel: '5.5 × 8.5 in',
    category: 'Standard',
    widthIn: 5.5,
    heightIn: 8.5,
    widthPx: 528,
    heightPx: 816,
  },
  quarto: {
    label: 'Quarto (Kwarto)',
    sublabel: '210 × 280 mm',
    category: 'Standard',
    widthIn: 8.27,
    heightIn: 11.02,
    widthPx: 794,
    heightPx: 1058,
  },
  a3: {
    label: 'A3',
    sublabel: '297 × 420 mm',
    category: 'ISO Series',
    widthIn: 11.69,
    heightIn: 16.54,
    widthPx: 1122,
    heightPx: 1588,
  },
  a5: {
    label: 'A5',
    sublabel: '148 × 210 mm',
    category: 'ISO Series',
    widthIn: 5.83,
    heightIn: 8.27,
    widthPx: 560,
    heightPx: 794,
  },
  a6: {
    label: 'A6',
    sublabel: '105 × 148 mm',
    category: 'ISO Series',
    widthIn: 4.13,
    heightIn: 5.83,
    widthPx: 396,
    heightPx: 560,
  },
  b4: {
    label: 'B4 (ISO)',
    sublabel: '250 × 353 mm',
    category: 'ISO Series',
    widthIn: 9.84,
    heightIn: 13.9,
    widthPx: 945,
    heightPx: 1334,
  },
  b5: {
    label: 'B5 (ISO)',
    sublabel: '176 × 250 mm',
    category: 'ISO Series',
    widthIn: 6.93,
    heightIn: 9.84,
    widthPx: 665,
    heightPx: 945,
  },
  jis_b5: {
    label: 'B5 (JIS)',
    sublabel: '182 × 257 mm',
    category: 'ISO Series',
    widthIn: 7.17,
    heightIn: 10.12,
    widthPx: 688,
    heightPx: 972,
  },
  tabloid: {
    label: 'Tabloid / Ledger',
    sublabel: '11 × 17 in',
    category: 'Publishing',
    widthIn: 11.0,
    heightIn: 17.0,
    widthPx: 1056,
    heightPx: 1632,
  },
  royal: {
    label: 'Royal Octavo',
    sublabel: '156 × 234 mm',
    category: 'Publishing',
    widthIn: 6.14,
    heightIn: 9.21,
    widthPx: 589,
    heightPx: 884,
  },
  trade6x9: {
    label: 'Trade Book 6×9',
    sublabel: '6 × 9 in',
    category: 'Publishing',
    widthIn: 6.0,
    heightIn: 9.0,
    widthPx: 576,
    heightPx: 864,
  },
  dl: {
    label: 'DL Envelope',
    sublabel: '99 × 210 mm',
    category: 'Envelopes',
    widthIn: 3.9,
    heightIn: 8.27,
    widthPx: 374,
    heightPx: 794,
  },
  c5: {
    label: 'C5 Envelope',
    sublabel: '162 × 229 mm',
    category: 'Envelopes',
    widthIn: 6.38,
    heightIn: 9.02,
    widthPx: 612,
    heightPx: 866,
  },
  custom: {
    label: 'Custom size',
    sublabel: 'Free dimensions',
    category: 'Standard',
    widthIn: 8.5,
    heightIn: 11.0,
    widthPx: 816,
    heightPx: 1056,
  },
};

export function resolvePaperDimensions(pageSetup: PageSetup): PaperDimensionInfo {
  if (pageSetup.paperSize === 'custom' && pageSetup.customSize) {
    const wIn = Math.max(0.5, Number(pageSetup.customSize.widthIn) || 8.5);
    const hIn = Math.max(0.5, Number(pageSetup.customSize.heightIn) || 11.0);
    const sublabel =
      pageSetup.customSize.unit === 'mm'
        ? `${Math.round(wIn * 25.4)} × ${Math.round(hIn * 25.4)} mm`
        : `${Math.round(wIn * 100) / 100} × ${Math.round(hIn * 100) / 100} in`;
    return {
      label: 'Custom',
      sublabel,
      category: 'Standard',
      widthIn: wIn,
      heightIn: hIn,
      widthPx: Math.round(wIn * 96),
      heightPx: Math.round(hIn * 96),
    };
  }
  return PAPER_DIMENSIONS[pageSetup.paperSize] || PAPER_DIMENSIONS.a4;
}

export function resolveOrientedDimensions(pageSetup: PageSetup): {
  widthIn: number;
  heightIn: number;
  widthPx: number;
  heightPx: number;
  effectiveOrientation: 'portrait' | 'landscape';
} {
  const dims = resolvePaperDimensions(pageSetup);
  if (pageSetup.paperSize === 'custom') {
    return {
      widthIn: dims.widthIn,
      heightIn: dims.heightIn,
      widthPx: dims.widthPx,
      heightPx: dims.heightPx,
      effectiveOrientation: dims.widthIn > dims.heightIn ? 'landscape' : 'portrait',
    };
  }
  const isLandscape = pageSetup.orientation === 'landscape';
  return {
    widthIn: isLandscape ? dims.heightIn : dims.widthIn,
    heightIn: isLandscape ? dims.widthIn : dims.heightIn,
    widthPx: isLandscape ? dims.heightPx : dims.widthPx,
    heightPx: isLandscape ? dims.widthPx : dims.heightPx,
    effectiveOrientation: pageSetup.orientation,
  };
}

export const MARGIN_PRESETS: Record<Exclude<MarginPreset, 'custom'>, { label: string; margins: MarginsConfig }> = {
  normal: {
    label: 'Normal (1 in)',
    margins: { top: 1, right: 0.9, bottom: 1, left: 0.9 },
  },
  narrow: {
    label: 'Narrow (0.5 in)',
    margins: { top: 0.5, right: 0.5, bottom: 0.5, left: 0.5 },
  },
  wide: {
    label: 'Wide (1.25 in)',
    margins: { top: 1, right: 1.25, bottom: 1, left: 1.25 },
  },
};

export const PAGE_COLOR_OPTIONS = [
  { label: 'Pure White', value: '#FFFFFF' },
  { label: 'Warm Paper', value: '#FDFBF7' },
  { label: 'Soft Cream', value: '#FAF7F0' },
  { label: 'Cool Mist', value: '#F8FAFC' },
];

export const DEFAULT_PAGE_SETUP: PageSetup = {
  paperSize: 'a4',
  orientation: 'portrait',
  marginPreset: 'normal',
  margins: { top: 1, right: 0.9, bottom: 1, left: 0.9 },
  pageColor: '#FFFFFF',
  pageless: false,
  columns: 1,
};

export const DEFAULT_HEADER_FOOTER: HeaderFooterConfig = {
  showHeader: false,
  showFooter: false,
  headerText: '',
  footerText: '',
  headerSlots: { left: '', center: '', right: '' },
  footerSlots: { left: '', center: '', right: '' },
  differentFirstPage: false,
  firstPageHeaderText: '',
  firstPageFooterText: '',
  firstPageHeaderAlign: 'left',
  firstPageFooterAlign: 'left',
  firstPageHeaderSlots: { left: '', center: '', right: '' },
  firstPageFooterSlots: { left: '', center: '', right: '' },
  showPageNumbers: false,
  pageNumberPosition: 'footer',
  pageNumberFormat: 'arabic',
  pageNumberAlign: 'right',
  pageNumberStart: 1,
  hidePageNumberOnFirstPage: false,
  headerAlign: 'left',
  footerAlign: 'left',
};

export function toRomanNumeral(num: number, uppercase = false): string {
  const n = Math.max(1, Math.floor(num));
  const table: [number, string][] = [
    [1000, 'm'],
    [900, 'cm'],
    [500, 'd'],
    [400, 'cd'],
    [100, 'c'],
    [90, 'xc'],
    [50, 'l'],
    [40, 'xl'],
    [10, 'x'],
    [9, 'ix'],
    [5, 'v'],
    [4, 'iv'],
    [1, 'i'],
  ];
  let rem = n;
  let out = '';
  for (const [val, sym] of table) {
    while (rem >= val) {
      out += sym;
      rem -= val;
    }
  }
  return uppercase ? out.toUpperCase() : out;
}

export const PAGE_NUMBER_FORMAT_OPTIONS: {
  v: PageNumberFormat;
  label: string;
  shortLabel: string;
  desc: string;
}[] = [
  { v: 'arabic', label: '1, 2, 3', shortLabel: '1,2,3', desc: 'Angka' },
  { v: 'arabic-padded', label: '01, 02, 03', shortLabel: '01,02', desc: 'Angka 01' },
  { v: 'roman-lower', label: 'i, ii, iii', shortLabel: 'i,ii', desc: 'Romawi kecil' },
  { v: 'roman-upper', label: 'I, II, III', shortLabel: 'I,II', desc: 'Romawi besar' },
  { v: 'alpha-lower', label: 'a, b, c', shortLabel: 'a,b,c', desc: 'Huruf kecil' },
  { v: 'alpha-upper', label: 'A, B, C', shortLabel: 'A,B,C', desc: 'Huruf besar' },
];

export const ORDERED_LIST_FORMAT_OPTIONS: {
  type: '1' | 'a' | 'A' | 'i' | 'I';
  label: string;
  desc: string;
}[] = [
  { type: '1', label: '1. 2. 3.', desc: 'Angka' },
  { type: 'a', label: 'a. b. c.', desc: 'Huruf kecil' },
  { type: 'A', label: 'A. B. C.', desc: 'Huruf besar' },
  { type: 'i', label: 'i. ii. iii.', desc: 'Romawi kecil' },
  { type: 'I', label: 'I. II. III.', desc: 'Romawi besar' },
];

export function toAlphaNumeral(num: number, uppercase = false): string {
  let n = Math.max(1, Math.floor(num));
  let out = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(97 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return uppercase ? out.toUpperCase() : out;
}

export function applyCapsLockToFormat(
  format: PageNumberFormat,
  capsLockOn: boolean
): PageNumberFormat {
  if (capsLockOn) {
    if (format === 'roman-lower') return 'roman-upper';
    if (format === 'alpha-lower') return 'alpha-upper';
  } else {
    if (format === 'roman-upper') return 'roman-lower';
    if (format === 'alpha-upper') return 'alpha-lower';
  }
  return format;
}

export function applyCapsLockToListType(listType: string, capsLockOn: boolean): string {
  if (capsLockOn) {
    if (listType === 'a') return 'A';
    if (listType === 'i') return 'I';
  } else {
    if (listType === 'A') return 'a';
    if (listType === 'I') return 'i';
  }
  return listType;
}

export function formatPageNumber(
  pageNum: number,
  format: PageNumberFormat = 'arabic',
  startNum = 1
): string {
  const start = Math.max(1, Math.floor(Number(startNum) || 1));
  const n = Math.max(1, Math.floor(pageNum) + start - 1);
  switch (format) {
    case 'arabic-padded':
      return String(n).padStart(2, '0');
    case 'roman-lower':
      return toRomanNumeral(n, false);
    case 'roman-upper':
      return toRomanNumeral(n, true);
    case 'alpha-lower':
      return toAlphaNumeral(n, false);
    case 'alpha-upper':
      return toAlphaNumeral(n, true);
    case 'arabic':
    default:
      return String(n);
  }
}

export function resolvePageNumberLabel(
  hf: HeaderFooterConfig,
  pos: 'header' | 'footer',
  pageNum: number
): string {
  if (!hf.showPageNumbers || hf.pageNumberPosition !== pos) return '';
  if (hf.hidePageNumberOnFirstPage && pageNum === 1) return '';
  return formatPageNumber(pageNum, hf.pageNumberFormat, hf.pageNumberStart || 1);
}

export function resolveUnifiedBand(
  hf: HeaderFooterConfig,
  pos: 'header' | 'footer',
  pageNum = 1
): { text: string; align: 'left' | 'center' | 'right' } {
  const isFirst = Boolean(hf.differentFirstPage && pageNum === 1);
  const directText = isFirst
    ? pos === 'header'
      ? hf.firstPageHeaderText
      : hf.firstPageFooterText
    : pos === 'header'
    ? hf.headerText
    : hf.footerText;
  const legacySlots = isFirst
    ? pos === 'header'
      ? hf.firstPageHeaderSlots
      : hf.firstPageFooterSlots
    : pos === 'header'
    ? hf.headerSlots
    : hf.footerSlots;
  const fallbackAlign =
    (isFirst
      ? pos === 'header'
        ? hf.firstPageHeaderAlign || hf.headerAlign
        : hf.firstPageFooterAlign || hf.footerAlign
      : pos === 'header'
      ? hf.headerAlign
      : hf.footerAlign) || 'left';

  if (typeof directText === 'string' && directText.length > 0) {
    return { text: directText, align: fallbackAlign };
  }

  // Migrate any legacy slot text seamlessly without losing user input
  if (legacySlots) {
    if (legacySlots.center) {
      return { text: legacySlots.center, align: fallbackAlign !== 'left' ? fallbackAlign : 'center' };
    }
    if (legacySlots.right) {
      return { text: legacySlots.right, align: fallbackAlign !== 'left' ? fallbackAlign : 'right' };
    }
    if (legacySlots.left) {
      return { text: legacySlots.left, align: fallbackAlign };
    }
  }

  return { text: '', align: fallbackAlign };
}

export function resolveBandSlots(
  hf: HeaderFooterConfig,
  pos: 'header' | 'footer',
  pageNumberText?: string,
  pageNum = 1
): { left: string; center: string; right: string } {
  const { text, align } = resolveUnifiedBand(hf, pos, pageNum);
  const isFirst = Boolean(hf.differentFirstPage && pageNum === 1);
  const showFlag = isFirst ? true : pos === 'header' ? hf.showHeader : hf.showFooter;

  const buckets: Record<'left' | 'center' | 'right', string[]> = {
    left: [],
    center: [],
    right: [],
  };

  if (showFlag && text.trim()) {
    buckets[align].push(text.trim());
  }

  if (hf.showPageNumbers && hf.pageNumberPosition === pos && pageNumberText) {
    const numAlign = hf.pageNumberAlign || 'right';
    buckets[numAlign].push(pageNumberText);
  }

  return {
    left: buckets.left.join(' · '),
    center: buckets.center.join(' · '),
    right: buckets.right.join(' · '),
  };
}

export const ZOOM_LEVELS = [50, 75, 90, 100, 115, 125, 150, 175, 200];

export const SPECIAL_CHARACTER_GROUPS: { group: string; chars: { symbol: string; name: string }[] }[] = [
  {
    group: 'Typography & Punctuation',
    chars: [
      { symbol: '—', name: 'Em dash' },
      { symbol: '–', name: 'En dash' },
      { symbol: '…', name: 'Ellipsis' },
      { symbol: '•', name: 'Bullet' },
      { symbol: '§', name: 'Section sign' },
      { symbol: '¶', name: 'Pilcrow' },
      { symbol: '†', name: 'Dagger' },
      { symbol: '‡', name: 'Double dagger' },
      { symbol: '©', name: 'Copyright' },
      { symbol: '®', name: 'Registered' },
      { symbol: '™', name: 'Trademark' },
      { symbol: '°', name: 'Degree' },
    ],
  },
  {
    group: 'Arrows',
    chars: [
      { symbol: '→', name: 'Right arrow' },
      { symbol: '←', name: 'Left arrow' },
      { symbol: '↑', name: 'Up arrow' },
      { symbol: '↓', name: 'Down arrow' },
      { symbol: '↔', name: 'Left right arrow' },
      { symbol: '⇒', name: 'Double right arrow' },
      { symbol: '⇔', name: 'If and only if' },
      { symbol: '↗', name: 'North east arrow' },
      { symbol: '↘', name: 'South east arrow' },
      { symbol: '↩', name: 'Return arrow' },
    ],
  },
  {
    group: 'Math & Logic',
    chars: [
      { symbol: '±', name: 'Plus-minus' },
      { symbol: '×', name: 'Multiply' },
      { symbol: '÷', name: 'Divide' },
      { symbol: '≠', name: 'Not equal' },
      { symbol: '≈', name: 'Approximately equal' },
      { symbol: '≤', name: 'Less than or equal' },
      { symbol: '≥', name: 'Greater than or equal' },
      { symbol: '∞', name: 'Infinity' },
      { symbol: '∑', name: 'Summation' },
      { symbol: '√', name: 'Square root' },
      { symbol: '∆', name: 'Delta' },
      { symbol: 'π', name: 'Pi' },
    ],
  },
  {
    group: 'Currency',
    chars: [
      { symbol: '$', name: 'Dollar' },
      { symbol: '€', name: 'Euro' },
      { symbol: '£', name: 'Pound' },
      { symbol: '¥', name: 'Yen / Yuan' },
      { symbol: '₩', name: 'Won' },
      { symbol: '₹', name: 'Rupee' },
      { symbol: '฿', name: 'Baht' },
      { symbol: '¢', name: 'Cent' },
    ],
  },
  {
    group: 'Status & Marks',
    chars: [
      { symbol: '✓', name: 'Check mark' },
      { symbol: '✕', name: 'Cross mark' },
      { symbol: '★', name: 'Filled star' },
      { symbol: '☆', name: 'Outline star' },
      { symbol: '◆', name: 'Diamond' },
      { symbol: '●', name: 'Filled circle' },
      { symbol: '○', name: 'Empty circle' },
      { symbol: '■', name: 'Square' },
    ],
  },
];

export const AVATAR_COLORS = [
  '#2563EB', '#0D9488', '#D97706', '#DC2626', '#7C3AED', '#059669', '#DB2777', '#4F46E5',
];
