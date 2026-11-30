import type {
  HeaderFooterConfig,
  MarginPreset,
  MarginsConfig,
  PageNumberFormat,
  PageSetup,
} from '../types/document';
import {
  EXTENDED_GOOGLE_FONTS,
  FEATURED_TOP_FONTS,
  type RawFontSeed,
} from './fontsCatalog';

export interface FontFamilyOption {
  label: string;
  value: string;
  category: 'Sans' | 'Serif' | 'Mono' | 'Display';
}

const SYSTEM_ONLY_FONTS = new Set([
  'Arial',
  'Helvetica',
  'Calibri',
  'Segoe UI',
  'Tahoma',
  'Verdana',
  'Trebuchet MS',
  'Lucida Sans',
  'Century Gothic',
  'Franklin Gothic Medium',
  'Gill Sans',
  'Optima',
  'Candara',
  'Georgia',
  'Times New Roman',
  'Cambria',
  'Garamond',
  'Palatino',
  'Book Antiqua',
  'Bookman Old Style',
  'Century Schoolbook',
  'Baskerville',
  'Didot',
  'Hoefler Text',
  'Consolas',
  'Courier New',
  'Monaco',
  'Menlo',
  'Impact',
  'Comic Sans MS',
]);

const loadedGoogleFontLabels = new Set<string>();

export function ensureGoogleFontLoaded(fontLabel: string): void {
  if (typeof document === 'undefined' || !fontLabel || SYSTEM_ONLY_FONTS.has(fontLabel)) return;
  if (loadedGoogleFontLabels.has(fontLabel)) return;
  loadedGoogleFontLabels.add(fontLabel);
  const familyQuery = encodeURIComponent(fontLabel).replace(/%20/g, '+');
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?family=${familyQuery}:ital,wght@0,400;0,600;0,700;1,400&display=swap`;
  document.head.appendChild(link);
}

function inferFontCategory(label: string): FontFamilyOption['category'] {
  const lower = label.toLowerCase();
  if (lower.includes('mono') || lower.includes('code') || ['consolas', 'courier new', 'monaco', 'menlo', 'inconsolata', 'cousine'].includes(lower)) {
    return 'Mono';
  }
  if (lower.includes('serif') || lower.includes('garamond') || lower.includes('baskerville') || lower.includes('mincho') || ['georgia', 'times new roman', 'cambria', 'palatino', 'lora', 'merriweather', 'playfair display', 'bitter', 'arvo', 'spectral', 'domine', 'vollkorn', 'cinzel', 'newsreader', 'literata', 'fraunces', 'bodoni moda', 'prata', 'cardo', 'neuton', 'rokkitt', 'tinos', 'gelasio', 'alegreya', 'unna', 'alice', 'book antiqua', 'bookman old style', 'century schoolbook', 'didot', 'hoefler text'].includes(lower)) {
    return 'Serif';
  }
  if (lower.includes('script') || lower.includes('display') || lower.includes('brush') || lower.includes('hand') || lower.includes('stencil') || lower.includes('comic') || ['impact', 'oswald', 'bebas neue', 'anton', 'righteous', 'caveat', 'pacifico', 'lobster', 'satisfy', 'great vibes', 'sacramento', 'yellowtail', 'cookie', 'allura', 'amatic sc', 'kalam', 'bangers', 'fredoka', 'monoton', 'orbitron', 'audiowide'].includes(lower)) {
    return 'Display';
  }
  return 'Sans';
}

function toFontOption(seed: RawFontSeed): FontFamilyOption {
  const label = Array.isArray(seed) ? seed[0] : seed;
  const customValue = Array.isArray(seed) ? seed[1] : undefined;
  const category = inferFontCategory(label);
  const fallback =
    category === 'Mono'
      ? 'Consolas, monospace'
      : category === 'Serif'
        ? 'Georgia, serif'
        : category === 'Display'
          ? 'cursive, sans-serif'
          : 'Arial, sans-serif';
  const quoted = label.includes(' ') ? `"${label}"` : label;
  return {
    label,
    value: customValue || `${quoted}, ${fallback}`,
    category,
  };
}

function buildFontFamiliesCatalog(targetCount = 1000): FontFamilyOption[] {
  const result: FontFamilyOption[] = [];
  const seen = new Set<string>();
  const combined: RawFontSeed[] = [...FEATURED_TOP_FONTS, ...EXTENDED_GOOGLE_FONTS];

  for (const seed of combined) {
    const label = Array.isArray(seed) ? seed[0] : seed;
    const key = label.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    result.push(toFontOption(seed));
    if (result.length >= targetCount) break;
  }

  return result;
}

export const FONT_FAMILIES: FontFamilyOption[] = buildFontFamiliesCatalog(1000);

export const FONT_SIZES: number[] = Array.from({ length: 1000 }, (_, i) => i + 1);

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
  category:
    | 'Standard'
    | 'ISO Series'
    | 'JIS Series'
    | 'ANSI & Arch'
    | 'Publishing'
    | 'Photo & Cards'
    | 'Envelopes'
    | 'Slides';
  widthIn: number;
  heightIn: number;
  widthPx: number;
  heightPx: number;
}

const mmPaper = (
  label: string,
  wMm: number,
  hMm: number,
  category: PaperDimensionInfo['category']
): PaperDimensionInfo => {
  const widthIn = Math.round((wMm / 25.4) * 100) / 100;
  const heightIn = Math.round((hMm / 25.4) * 100) / 100;
  return {
    label,
    sublabel: `${wMm} × ${hMm} mm`,
    category,
    widthIn,
    heightIn,
    widthPx: Math.round(widthIn * 96),
    heightPx: Math.round(heightIn * 96),
  };
};

const inPaper = (
  label: string,
  wIn: number,
  hIn: number,
  category: PaperDimensionInfo['category'],
  sub?: string
): PaperDimensionInfo => ({
  label,
  sublabel: sub || `${wIn} × ${hIn} in`,
  category,
  widthIn: wIn,
  heightIn: hIn,
  widthPx: Math.round(wIn * 96),
  heightPx: Math.round(hIn * 96),
});

export const PAPER_DIMENSIONS: Record<string, PaperDimensionInfo> = {
  // Core Standard
  a4: mmPaper('A4', 210, 297, 'Standard'),
  f4: mmPaper('F4 / Folio', 215, 330, 'Standard'),
  letter: inPaper('US Letter', 8.5, 11.0, 'Standard', '8.5 × 11 in'),
  legal: inPaper('US Legal', 8.5, 14.0, 'Standard', '8.5 × 14 in'),
  executive: inPaper('Executive', 7.25, 10.5, 'Standard'),
  statement: inPaper('Statement', 5.5, 8.5, 'Standard'),
  quarto: mmPaper('Quarto (Kwarto)', 210, 280, 'Standard'),
  half_letter: inPaper('Half Letter', 5.5, 8.5, 'Standard'),
  junior_legal: inPaper('Junior Legal', 5.0, 8.0, 'Standard'),
  gov_letter: inPaper('Government Letter', 8.0, 10.5, 'Standard'),
  gov_legal: inPaper('Government Legal', 8.5, 13.0, 'Standard'),
  folio_uk: inPaper('Folio (UK)', 8.27, 13.0, 'Standard'),
  foolscap: inPaper('Foolscap Folio', 8.5, 13.5, 'Standard'),
  // ISO A Series (A0–A10)
  a0: mmPaper('A0', 841, 1189, 'ISO Series'),
  a1: mmPaper('A1', 594, 841, 'ISO Series'),
  a2: mmPaper('A2', 420, 594, 'ISO Series'),
  a3: mmPaper('A3', 297, 420, 'ISO Series'),
  a5: mmPaper('A5', 148, 210, 'ISO Series'),
  a6: mmPaper('A6', 105, 148, 'ISO Series'),
  a7: mmPaper('A7', 74, 105, 'ISO Series'),
  a8: mmPaper('A8', 52, 74, 'ISO Series'),
  a9: mmPaper('A9', 37, 52, 'ISO Series'),
  a10: mmPaper('A10', 26, 37, 'ISO Series'),
  // ISO B Series (B0–B10)
  b0: mmPaper('B0 (ISO)', 1000, 1414, 'ISO Series'),
  b1: mmPaper('B1 (ISO)', 707, 1000, 'ISO Series'),
  b2: mmPaper('B2 (ISO)', 500, 707, 'ISO Series'),
  b3: mmPaper('B3 (ISO)', 353, 500, 'ISO Series'),
  b4: mmPaper('B4 (ISO)', 250, 353, 'ISO Series'),
  b5: mmPaper('B5 (ISO)', 176, 250, 'ISO Series'),
  b6: mmPaper('B6 (ISO)', 125, 176, 'ISO Series'),
  b7: mmPaper('B7 (ISO)', 88, 125, 'ISO Series'),
  b8: mmPaper('B8 (ISO)', 62, 88, 'ISO Series'),
  b9: mmPaper('B9 (ISO)', 44, 62, 'ISO Series'),
  b10: mmPaper('B10 (ISO)', 31, 44, 'ISO Series'),
  // ISO Press RA & SRA Series
  ra0: mmPaper('RA0', 860, 1220, 'ISO Series'),
  ra1: mmPaper('RA1', 610, 860, 'ISO Series'),
  ra2: mmPaper('RA2', 430, 610, 'ISO Series'),
  ra3: mmPaper('RA3', 305, 430, 'ISO Series'),
  ra4: mmPaper('RA4', 215, 305, 'ISO Series'),
  sra0: mmPaper('SRA0', 900, 1280, 'ISO Series'),
  sra1: mmPaper('SRA1', 640, 900, 'ISO Series'),
  sra2: mmPaper('SRA2', 450, 640, 'ISO Series'),
  sra3: mmPaper('SRA3', 320, 450, 'ISO Series'),
  sra4: mmPaper('SRA4', 225, 320, 'ISO Series'),
  // JIS (Japanese) Series
  jis_b0: mmPaper('B0 (JIS)', 1030, 1456, 'JIS Series'),
  jis_b1: mmPaper('B1 (JIS)', 728, 1030, 'JIS Series'),
  jis_b2: mmPaper('B2 (JIS)', 515, 728, 'JIS Series'),
  jis_b3: mmPaper('B3 (JIS)', 364, 515, 'JIS Series'),
  jis_b4: mmPaper('B4 (JIS)', 257, 364, 'JIS Series'),
  jis_b5: mmPaper('B5 (JIS)', 182, 257, 'JIS Series'),
  jis_b6: mmPaper('B6 (JIS)', 128, 182, 'JIS Series'),
  jis_b7: mmPaper('B7 (JIS)', 91, 128, 'JIS Series'),
  jis_b8: mmPaper('B8 (JIS)', 64, 91, 'JIS Series'),
  jis_b9: mmPaper('B9 (JIS)', 45, 64, 'JIS Series'),
  jis_b10: mmPaper('B10 (JIS)', 32, 45, 'JIS Series'),
  shiroku_4: mmPaper('Shiroku-ban 4', 264, 379, 'JIS Series'),
  kiku_4: mmPaper('Kiku 4', 227, 306, 'JIS Series'),
  // ANSI & Architectural Series
  tabloid: inPaper('Tabloid / Ledger', 11.0, 17.0, 'ANSI & Arch', '11 × 17 in'),
  ansi_a: inPaper('ANSI A', 8.5, 11.0, 'ANSI & Arch'),
  ansi_b: inPaper('ANSI B', 11.0, 17.0, 'ANSI & Arch'),
  ansi_c: inPaper('ANSI C', 17.0, 22.0, 'ANSI & Arch'),
  ansi_d: inPaper('ANSI D', 22.0, 34.0, 'ANSI & Arch'),
  ansi_e: inPaper('ANSI E', 34.0, 44.0, 'ANSI & Arch'),
  arch_a: inPaper('Arch A', 9.0, 12.0, 'ANSI & Arch'),
  arch_b: inPaper('Arch B', 12.0, 18.0, 'ANSI & Arch'),
  arch_c: inPaper('Arch C', 18.0, 24.0, 'ANSI & Arch'),
  arch_d: inPaper('Arch D', 24.0, 36.0, 'ANSI & Arch'),
  arch_e: inPaper('Arch E', 36.0, 48.0, 'ANSI & Arch'),
  arch_e1: inPaper('Arch E1', 30.0, 42.0, 'ANSI & Arch'),
  // Publishing & Books
  royal: mmPaper('Royal Octavo', 156, 234, 'Publishing'),
  trade6x9: inPaper('Trade Book 6×9', 6.0, 9.0, 'Publishing'),
  pocket_4x7: inPaper('Pocket Paperback', 4.25, 6.87, 'Publishing'),
  digest_5x8: inPaper('Digest (5.5×8.5)', 5.5, 8.5, 'Publishing'),
  novella_5x8: inPaper('Novella (5×8)', 5.0, 8.0, 'Publishing'),
  crown_octavo: mmPaper('Crown Octavo', 123, 186, 'Publishing'),
  demy_octavo: mmPaper('Demy Octavo', 138, 216, 'Publishing'),
  crown_quarto: mmPaper('Crown Quarto', 189, 246, 'Publishing'),
  b_format: mmPaper('B-Format Paperback', 129, 198, 'Publishing'),
  academic_7x10: inPaper('Academic Journal', 7.0, 10.0, 'Publishing'),
  comic_us: inPaper('US Comic Trim', 6.625, 10.25, 'Publishing'),
  manga_tankobon: mmPaper('Manga Tankobon', 128, 182, 'Publishing'),
  square_210: mmPaper('Square 210', 210, 210, 'Publishing'),
  square_12in: inPaper('Square 12×12', 12.0, 12.0, 'Publishing'),
  // ISO C Envelopes & Mail
  dl: mmPaper('DL Envelope', 99, 210, 'Envelopes'),
  c0: mmPaper('C0 Envelope', 917, 1297, 'Envelopes'),
  c1: mmPaper('C1 Envelope', 648, 917, 'Envelopes'),
  c2: mmPaper('C2 Envelope', 458, 648, 'Envelopes'),
  c3: mmPaper('C3 Envelope', 324, 458, 'Envelopes'),
  c4: mmPaper('C4 Envelope', 229, 324, 'Envelopes'),
  c5: mmPaper('C5 Envelope', 162, 229, 'Envelopes'),
  c6: mmPaper('C6 Envelope', 114, 162, 'Envelopes'),
  c7: mmPaper('C7 Envelope', 81, 114, 'Envelopes'),
  c8: mmPaper('C8 Envelope', 57, 81, 'Envelopes'),
  c9: mmPaper('C9 Envelope', 40, 57, 'Envelopes'),
  c10: mmPaper('C10 Envelope', 28, 40, 'Envelopes'),
  e4: mmPaper('E4 Envelope', 280, 400, 'Envelopes'),
  // Photo R-Series, Cards & Posters
  photo_2r: inPaper('Photo 2R', 2.5, 3.5, 'Photo & Cards'),
  photo_3r: inPaper('Photo 3R', 3.5, 5.0, 'Photo & Cards'),
  photo_4r: inPaper('Photo 4R', 4.0, 6.0, 'Photo & Cards'),
  photo_5r: inPaper('Photo 5R', 5.0, 7.0, 'Photo & Cards'),
  photo_6r: inPaper('Photo 6R', 6.0, 8.0, 'Photo & Cards'),
  photo_8r: inPaper('Photo 8R', 8.0, 10.0, 'Photo & Cards'),
  photo_8r_plus: inPaper('Photo 8R Plus (S8R)', 8.0, 12.0, 'Photo & Cards'),
  photo_10r: inPaper('Photo 10R', 10.0, 12.0, 'Photo & Cards'),
  photo_11r: inPaper('Photo 11R', 11.0, 14.0, 'Photo & Cards'),
  photo_12r: inPaper('Photo 12R', 12.0, 18.0, 'Photo & Cards'),
  photo_16r: inPaper('Photo 16R', 16.0, 20.0, 'Photo & Cards'),
  photo_20r: inPaper('Photo 20R', 20.0, 24.0, 'Photo & Cards'),
  postcard_a6: mmPaper('Postcard A6', 100, 148, 'Photo & Cards'),
  business_card_us: inPaper('Business Card (US)', 3.5, 2.0, 'Photo & Cards'),
  business_card_eu: mmPaper('Business Card (EU/ID)', 85, 55, 'Photo & Cards'),
  id_card: mmPaper('ID Card / KTP (CR80)', 85.6, 54, 'Photo & Cards'),
  passport_photo: mmPaper('Pas Foto 35×45', 35, 45, 'Photo & Cards'),
  index_3x5: inPaper('Index Card 3×5', 3.0, 5.0, 'Photo & Cards'),
  index_4x6: inPaper('Index Card 4×6', 4.0, 6.0, 'Photo & Cards'),
  index_5x8: inPaper('Index Card 5×8', 5.0, 8.0, 'Photo & Cards'),
  poster_700x1000: mmPaper('Poster B1 (700×1000)', 700, 1000, 'Photo & Cards'),
  max_1000x1000: mmPaper('Banner Square 1000', 1000, 1000, 'Photo & Cards'),
  // Slides
  slides_16_9: inPaper('Slides 16:9 Widescreen', 10.0, 5.625, 'Slides'),
  slides_4_3: inPaper('Slides 4:3 Standard', 10.0, 7.5, 'Slides'),
  slides_16_10: inPaper('Slides 16:10', 10.0, 6.25, 'Slides'),
  custom: {
    label: 'Custom size',
    sublabel: 'Free 1–1000',
    category: 'Standard',
    widthIn: 8.5,
    heightIn: 11.0,
    widthPx: 816,
    heightPx: 1056,
  },
};

export function resolvePaperDimensions(pageSetup: PageSetup): PaperDimensionInfo {
  if (pageSetup.paperSize === 'custom' && pageSetup.customSize) {
    const unit = pageSetup.customSize.unit || 'in';
    const minIn = unit === 'mm' ? 10 / 25.4 : 0.5;
    const maxIn = unit === 'mm' ? 1000 / 25.4 : 1000;
    const wIn = Math.max(minIn, Math.min(maxIn, Number(pageSetup.customSize.widthIn) || 8.5));
    const hIn = Math.max(minIn, Math.min(maxIn, Number(pageSetup.customSize.heightIn) || 11.0));
    const sublabel =
      unit === 'mm'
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
