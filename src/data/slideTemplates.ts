import type { JSONContent } from '@tiptap/core';
import type { SlideDecorTheme } from '../types/document';

export type SlideTemplateCategory = 'Kerja' | 'Pendidikan' | 'Bisnis' | 'Editorial';

export interface SlideDesignTemplate {
  id: string;
  name: string;
  category: SlideTemplateCategory;
  tags: string[];
  pageColor: string;
  accentColor: string;
  decorTheme: SlideDecorTheme;
  aspectRatio: '16:9' | '4:3';
  transition: 'none' | 'fade' | 'slide';
  slides: JSONContent[][];
}

export const SLIDE_TEMPLATE_CATEGORIES: Array<'Semua' | SlideTemplateCategory> = [
  'Semua',
  'Kerja',
  'Pendidikan',
  'Bisnis',
  'Editorial',
];

export const CURATED_SLIDE_SWATCHES: Array<{
  label: string;
  value: string;
  tone: 'light' | 'dark';
}> = [
  { label: 'Putih Bersih', value: '#FFFFFF', tone: 'light' },
  { label: 'Warm Paper', value: '#FAF8F5', tone: 'light' },
  { label: 'Cool Slate', value: '#F8FAFC', tone: 'light' },
  { label: 'Sage Ivory', value: '#F4F7F4', tone: 'light' },
  { label: 'Warm Sand', value: '#FFFDF7', tone: 'light' },
  { label: 'Obsidian Dark', value: '#0F172A', tone: 'dark' },
  { label: 'Midnight Navy', value: '#1E293B', tone: 'dark' },
  { label: 'Charcoal Ink', value: '#18181B', tone: 'dark' },
];

type TextMarkSpec = {
  bold?: boolean;
  italic?: boolean;
  color?: string;
  fontFamily?: string;
  fontSize?: string;
};

type IconKind =
  | 'brain'
  | 'atom'
  | 'book'
  | 'chart'
  | 'target'
  | 'rocket'
  | 'shield'
  | 'compass'
  | 'layers'
  | 'globe'
  | 'mail';

type SceneKind = 'academic' | 'work' | 'engineering' | 'policy' | 'growth';

function txt(text: string, spec?: TextMarkSpec): JSONContent {
  const marks: Array<{ type: string; attrs?: Record<string, unknown> }> = [];
  if (spec?.bold) marks.push({ type: 'bold' });
  if (spec?.italic) marks.push({ type: 'italic' });
  const textStyleAttrs: Record<string, string> = {};
  if (spec?.color) textStyleAttrs.color = spec.color;
  if (spec?.fontFamily) textStyleAttrs.fontFamily = spec.fontFamily;
  if (spec?.fontSize) textStyleAttrs.fontSize = spec.fontSize;
  if (Object.keys(textStyleAttrs).length > 0) {
    marks.push({ type: 'textStyle', attrs: textStyleAttrs });
  }
  return marks.length > 0 ? { type: 'text', text, marks } : { type: 'text', text };
}

function p(
  text: string | JSONContent[],
  align: 'left' | 'center' | 'right' = 'left'
): JSONContent {
  return {
    type: 'paragraph',
    attrs: { textAlign: align },
    content: typeof text === 'string' ? [txt(text)] : text,
  };
}

function twoToneHeading(
  topLine: string,
  bottomLine: string,
  opts: {
    topColor: string;
    bottomColor: string;
    topSize?: string;
    bottomSize?: string;
    align?: 'left' | 'center';
  }
): JSONContent {
  return {
    type: 'heading',
    attrs: { level: 1, textAlign: opts.align || 'left' },
    content: [
      txt(topLine.toUpperCase(), {
        bold: true,
        color: opts.topColor,
        fontSize: opts.topSize || '20pt',
      }),
      { type: 'hardBreak' },
      txt(bottomLine.toUpperCase(), {
        bold: true,
        color: opts.bottomColor,
        fontSize: opts.bottomSize || '22pt',
      }),
    ],
  };
}

function pillBadge(
  text: string,
  opts: {
    shape: 'pill' | 'outline-pill' | 'card';
    bgColor: string;
    borderColor?: string;
    textColor: string;
    fontSize?: string;
    bold?: boolean;
    align?: 'left' | 'center';
    accentDots?: [string, string];
  }
): JSONContent {
  return {
    type: 'callout',
    attrs: {
      variant: 'info',
      shape: opts.shape,
      bgColor: opts.bgColor,
      borderColor: opts.borderColor || opts.bgColor,
      textColor: opts.textColor,
      ...(opts.align ? { align: opts.align } : {}),
      ...(opts.accentDots ? { accentDots: `${opts.accentDots[0]},${opts.accentDots[1]}` } : {}),
    },
    content: [
      {
        type: 'paragraph',
        attrs: { textAlign: opts.align || 'center' },
        content: [
          txt(text, {
            bold: opts.bold ?? true,
            color: opts.textColor,
            fontSize: opts.fontSize || '10.5pt',
          }),
        ],
      },
    ],
  };
}

function frameBox(borderColor: string, inner: JSONContent): JSONContent {
  return {
    type: 'callout',
    attrs: {
      variant: 'info',
      shape: 'frame',
      borderColor,
      bgColor: 'transparent',
    },
    content: [inner],
  };
}

function cardRow(
  cells: Array<{
    bg: string;
    borderColor?: string;
    radius?: string;
    colwidth?: number;
    content: JSONContent[];
  }>
): JSONContent {
  return {
    type: 'table',
    attrs: { borderless: true, cardGrid: true },
    content: [
      {
        type: 'tableRow',
        content: cells.map((cell) => ({
          type: 'tableCell',
          attrs: {
            backgroundColor: cell.bg,
            ...(cell.borderColor ? { cellBorderColor: cell.borderColor } : {}),
            ...(cell.radius ? { cellRadius: cell.radius } : {}),
            ...(cell.colwidth ? { colwidth: [cell.colwidth] } : {}),
          },
          content: cell.content,
        })),
      },
    ],
  };
}

/* ============================================================================
 * Vector SVG Circle Icons & Editorial Illustrations
 * ========================================================================== */

function svgImg(
  svgMarkup: string,
  widthPct = '52px',
  align: 'left' | 'center' | 'right' = 'center',
  alt = 'Grafis slide'
): JSONContent {
  return {
    type: 'image',
    attrs: {
      src: `data:image/svg+xml,${encodeURIComponent(svgMarkup.trim())}`,
      widthPct,
      align,
      alt,
    },
  };
}

function svgCircleBadge(icon: IconKind, circleBg: string, iconInk: string): JSONContent {
  let glyph = '';
  if (icon === 'brain') {
    glyph = `<path d="M20 34v-4a6 6 0 0 1 0-12 5 5 0 0 1 8-2 5 5 0 0 1 8 2 6 6 0 0 1 0 12v4" fill="none" stroke="${iconInk}" stroke-width="2.2" stroke-linecap="round"/><line x1="28" y1="16" x2="28" y2="38" stroke="${iconInk}" stroke-width="2"/>`;
  } else if (icon === 'atom') {
    glyph = `<ellipse cx="28" cy="28" rx="14" ry="5.5" transform="rotate(35 28 28)" fill="none" stroke="${iconInk}" stroke-width="2"/><ellipse cx="28" cy="28" rx="14" ry="5.5" transform="rotate(-35 28 28)" fill="none" stroke="${iconInk}" stroke-width="2"/><circle cx="28" cy="28" r="2.6" fill="${iconInk}"/>`;
  } else if (icon === 'book') {
    glyph = `<path d="M16 18h10a2 2 0 0 1 2 2v18a2 2 0 0 0-2-2H16z" fill="none" stroke="${iconInk}" stroke-width="2.2" stroke-linejoin="round"/><path d="M40 18H30a2 2 0 0 0-2 2v18a2 2 0 0 1 2-2h10z" fill="none" stroke="${iconInk}" stroke-width="2.2" stroke-linejoin="round"/>`;
  } else if (icon === 'chart') {
    glyph = `<line x1="17" y1="36" x2="39" y2="36" stroke="${iconInk}" stroke-width="2.2" stroke-linecap="round"/><rect x="19" y="27" width="4" height="7" rx="1" fill="${iconInk}"/><rect x="26" y="21" width="4" height="13" rx="1" fill="${iconInk}"/><rect x="33" y="16" width="4" height="18" rx="1" fill="${iconInk}"/>`;
  } else if (icon === 'target') {
    glyph = `<circle cx="28" cy="28" r="12" fill="none" stroke="${iconInk}" stroke-width="2.2"/><circle cx="28" cy="28" r="6.5" fill="none" stroke="${iconInk}" stroke-width="2"/><circle cx="28" cy="28" r="2.5" fill="${iconInk}"/>`;
  } else if (icon === 'rocket') {
    glyph = `<path d="M28 15c5 4 7 10 7 16l-7 5-7-5c0-6 2-12 7-16z" fill="none" stroke="${iconInk}" stroke-width="2.2" stroke-linejoin="round"/><circle cx="28" cy="24" r="2.5" fill="${iconInk}"/>`;
  } else if (icon === 'shield') {
    glyph = `<path d="M28 15l11 4v8c0 7-4.5 11.5-11 14-6.5-2.5-11-7-11-14v-8z" fill="none" stroke="${iconInk}" stroke-width="2.2" stroke-linejoin="round"/><polyline points="23,28 26.5,31.5 33.5,24.5" fill="none" stroke="${iconInk}" stroke-width="2.2" stroke-linecap="round"/>`;
  } else if (icon === 'compass') {
    glyph = `<circle cx="28" cy="28" r="12" fill="none" stroke="${iconInk}" stroke-width="2.2"/><polygon points="33,23 26,26 23,33 30,30" fill="${iconInk}"/>`;
  } else if (icon === 'layers') {
    glyph = `<polygon points="28,16 39,22 28,28 17,22" fill="none" stroke="${iconInk}" stroke-width="2"/><polyline points="17,28 28,34 39,28" fill="none" stroke="${iconInk}" stroke-width="2"/><polyline points="17,33 28,39 39,33" fill="none" stroke="${iconInk}" stroke-width="2"/>`;
  } else if (icon === 'globe') {
    glyph = `<circle cx="28" cy="28" r="12" fill="none" stroke="${iconInk}" stroke-width="2.2"/><ellipse cx="28" cy="28" rx="5.5" ry="12" fill="none" stroke="${iconInk}" stroke-width="1.8"/><line x1="16" y1="28" x2="40" y2="28" stroke="${iconInk}" stroke-width="1.8"/>`;
  } else {
    glyph = `<rect x="16" y="19" width="24" height="18" rx="3" fill="none" stroke="${iconInk}" stroke-width="2.2"/><polyline points="17,21 28,29 39,21" fill="none" stroke="${iconInk}" stroke-width="2.2" stroke-linecap="round"/>`;
  }

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 56 56">
      <circle cx="28" cy="28" r="26" fill="${circleBg}"/>
      ${glyph}
    </svg>
  `;
  return svgImg(svg, '48px', 'center', icon);
}

function svgSceneIllustration(
  scene: SceneKind,
  primary: string,
  secondary: string,
  cardBg: string,
  ink: string
): JSONContent {
  let art = '';
  if (scene === 'academic') {
    art = `
      <rect x="28" y="24" width="120" height="148" rx="14" fill="${primary}" fill-opacity="0.1"/>
      <rect x="46" y="44" width="84" height="110" rx="10" fill="${primary}"/>
      <circle cx="88" cy="90" r="22" fill="${secondary}"/>
      <rect x="166" y="24" width="146" height="68" rx="14" fill="${cardBg}" stroke="${primary}" stroke-width="2"/>
      <line x1="184" y1="50" x2="290" y2="50" stroke="${primary}" stroke-width="6" stroke-linecap="round"/>
      <line x1="184" y1="70" x2="254" y2="70" stroke="${secondary}" stroke-width="6" stroke-linecap="round"/>
      <rect x="166" y="104" width="146" height="68" rx="14" fill="${secondary}"/>
      <circle cx="204" cy="138" r="18" fill="${cardBg}"/>
      <path d="M236 138h56" stroke="${cardBg}" stroke-width="6" stroke-linecap="round"/>
    `;
  } else if (scene === 'work') {
    art = `
      <rect x="28" y="22" width="284" height="150" rx="16" fill="${cardBg}" stroke="${primary}" stroke-width="1.5"/>
      <line x1="56" y1="146" x2="284" y2="146" stroke="${ink}" stroke-opacity="0.2" stroke-width="2"/>
      <rect x="68" y="100" width="34" height="46" rx="6" fill="${primary}" fill-opacity="0.35"/>
      <rect x="118" y="78" width="34" height="68" rx="6" fill="${primary}" fill-opacity="0.7"/>
      <rect x="168" y="58" width="34" height="88" rx="6" fill="${primary}"/>
      <rect x="218" y="44" width="34" height="102" rx="6" fill="${secondary}"/>
      <path d="M76 86l56-22 52-16 52-14" fill="none" stroke="${secondary}" stroke-width="3.5" stroke-linecap="round"/>
      <circle cx="236" cy="34" r="6" fill="${secondary}"/>
    `;
  } else if (scene === 'engineering') {
    art = `
      <rect x="28" y="22" width="284" height="150" rx="16" fill="${cardBg}" stroke="${primary}" stroke-width="1.5"/>
      <rect x="52" y="40" width="108" height="42" rx="10" fill="${primary}" fill-opacity="0.22" stroke="${primary}" stroke-width="1.5"/>
      <rect x="180" y="40" width="108" height="42" rx="10" fill="${secondary}" fill-opacity="0.22" stroke="${secondary}" stroke-width="1.5"/>
      <rect x="116" y="108" width="108" height="42" rx="10" fill="${primary}"/>
      <line x1="160" y1="61" x2="180" y2="61" stroke="${secondary}" stroke-width="2.5"/>
      <line x1="170" y1="82" x2="170" y2="108" stroke="${primary}" stroke-width="2.5"/>
      <circle cx="72" cy="61" r="7" fill="${primary}"/>
      <circle cx="200" cy="61" r="7" fill="${secondary}"/>
    `;
  } else if (scene === 'policy') {
    art = `
      <circle cx="122" cy="98" r="56" fill="${primary}" fill-opacity="0.16" stroke="${primary}" stroke-width="2"/>
      <circle cx="218" cy="98" r="56" fill="${secondary}" fill-opacity="0.22" stroke="${secondary}" stroke-width="2"/>
      <path d="M170 48a56 56 0 0 1 0 100 56 56 0 0 1 0-100z" fill="${primary}" fill-opacity="0.65"/>
      <circle cx="170" cy="98" r="13" fill="${cardBg}"/>
    `;
  } else {
    art = `
      <rect x="28" y="22" width="284" height="150" rx="16" fill="${cardBg}" stroke="${primary}" stroke-width="1.5"/>
      <path d="M52 146L118 118L176 126L236 78L288 52L288 146Z" fill="${secondary}" fill-opacity="0.24"/>
      <path d="M52 146L118 118L176 126L236 78L288 52" fill="none" stroke="${secondary}" stroke-width="4" stroke-linecap="round"/>
      <circle cx="288" cy="52" r="8" fill="${primary}" stroke="${cardBg}" stroke-width="3"/>
    `;
  }

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 196">
      <rect x="4" y="4" width="332" height="188" rx="22" fill="${cardBg}" stroke="${primary}" stroke-opacity="0.2" stroke-width="1.5"/>
      ${art}
    </svg>
  `;
  return svgImg(svg, '88%', 'center', 'Ilustrasi visual');
}

/* ============================================================================
 * Template Deck Composer (Implements All Page Layouts from Benchmark PDF)
 * ========================================================================== */

interface TemplateDeckSpec {
  id: string;
  name: string;
  category: SlideTemplateCategory;
  tags: string[];
  pageColor: string;
  primary: string;
  secondary: string;
  decorTheme: SlideDecorTheme;
  transition: 'none' | 'fade' | 'slide';
  darkMode?: boolean;
  scene: SceneKind;
  brand: string;
  heroTop: string;
  heroBottom: string;
  heroPill: string;
  author: string;
  date: string;
  introTop: string;
  introBottom: string;
  introPill: string;
  introText: string;
  cardsTop: string;
  cardsBottom: string;
  cardsPill: string;
  outlinedCards: Array<{ title: string; body: string }>;
  iconsTop: string;
  iconsBottom: string;
  iconsPill: string;
  iconCards: Array<{ icon: IconKind; title: string; body: string }>;
  splitTop: string;
  splitBottom: string;
  splitPill: string;
  splitSummary: string;
  splitBullets: Array<{ title: string; body: string }>;
  framedTop?: string;
  framedBottom?: string;
  framedPill?: string;
  framedCards?: Array<{ title: string; body: string }>;
  closingPill: string;
  website: string;
  email: string;
}

function composeTemplateDeck(s: TemplateDeckSpec): SlideDesignTemplate {
  const dark = Boolean(s.darkMode);
  const ink = dark ? '#FFFFFF' : '#0F172A';
  const bodyInk = dark ? '#CBD5E1' : '#1E293B';
  const outlineCardBg = dark ? '#1E293B' : '#FFFFFF';
  const solidCardBg = dark ? '#1E293B' : s.primary;
  const solidCardTitle = '#FFFFFF';
  const solidCardBody = dark ? '#E2E8F0' : '#F8FAFC';
  const circleTextInk = dark ? '#0F172A' : '#FFFFFF';

  const slides: JSONContent[][] = [
    /* SLIDE 1: Hero Cover (PDF Page 1) */
    [
      pillBadge(s.brand, {
        shape: 'outline-pill',
        bgColor: outlineCardBg,
        borderColor: s.primary,
        textColor: ink,
        fontSize: '10pt',
      }),
      twoToneHeading(s.heroTop, s.heroBottom, {
        topColor: s.primary,
        bottomColor: ink,
        topSize: '24pt',
        bottomSize: '34pt',
        align: 'center',
      }),
      pillBadge(s.heroPill, {
        shape: 'pill',
        bgColor: s.primary,
        textColor: circleTextInk,
        fontSize: '12pt',
      }),
      cardRow([
        {
          bg: outlineCardBg,
          borderColor: s.primary,
          radius: '9999px',
          content: [
            p([txt('Disusun oleh:', { color: bodyInk, fontSize: '9pt' })], 'center'),
            p([txt(s.author, { bold: true, color: ink, fontSize: '11pt' })], 'center'),
          ],
        },
        {
          bg: outlineCardBg,
          borderColor: s.primary,
          radius: '9999px',
          content: [
            p([txt('Tanggal:', { color: bodyInk, fontSize: '9pt' })], 'center'),
            p([txt(s.date, { bold: true, color: ink, fontSize: '11pt' })], 'center'),
          ],
        },
      ]),
    ],

    /* SLIDE 2: Editorial Overview (PDF Page 2) */
    [
      twoToneHeading(s.introTop, s.introBottom, {
        topColor: s.primary,
        bottomColor: ink,
      }),
      pillBadge(s.introPill, {
        shape: 'pill',
        bgColor: s.primary,
        textColor: circleTextInk,
        fontSize: '10.5pt',
        align: 'left',
        accentDots: [s.secondary, s.primary],
      }),
      p([txt(s.introText, { color: bodyInk, fontSize: '12.5pt' })]),
    ],

    /* SLIDE 3: 3 Outlined Rounded Cards (PDF Page 3) */
    [
      twoToneHeading(s.cardsTop, s.cardsBottom, {
        topColor: s.primary,
        bottomColor: ink,
      }),
      pillBadge(s.cardsPill, {
        shape: 'pill',
        bgColor: s.primary,
        textColor: circleTextInk,
        fontSize: '10.5pt',
        align: 'left',
        accentDots: [s.secondary, s.primary],
      }),
      cardRow(
        s.outlinedCards.map((c) => ({
          bg: outlineCardBg,
          borderColor: s.primary,
          radius: '18px',
          content: [
            p([txt(c.title, { bold: true, color: s.primary, fontSize: '12pt' })], 'center'),
            p([txt(c.body, { color: bodyInk, fontSize: '10pt' })], 'center'),
          ],
        }))
      ),
    ],

    /* SLIDE 4: 3 Solid Cards w/ Circular Vector Icon Badges (PDF Page 5) */
    [
      twoToneHeading(s.iconsTop, s.iconsBottom, {
        topColor: s.primary,
        bottomColor: ink,
      }),
      pillBadge(s.iconsPill, {
        shape: 'pill',
        bgColor: s.primary,
        textColor: circleTextInk,
        fontSize: '10.5pt',
        align: 'left',
        accentDots: [s.secondary, s.primary],
      }),
      cardRow(
        s.iconCards.map((c) => ({
          bg: solidCardBg,
          ...(dark ? { borderColor: s.secondary } : {}),
          radius: '18px',
          content: [
            svgCircleBadge(c.icon, s.secondary, '#0F172A'),
            p([txt(c.title, { bold: true, color: solidCardTitle, fontSize: '11.5pt' })], 'center'),
            p([txt(c.body, { color: solidCardBody, fontSize: '9.8pt' })], 'center'),
          ],
        }))
      ),
    ],

    /* SLIDE 5: Split Scene + Outlined Card Points (PDF Page 4 & 7) */
    [
      twoToneHeading(s.splitTop, s.splitBottom, {
        topColor: s.primary,
        bottomColor: ink,
      }),
      pillBadge(s.splitPill, {
        shape: 'pill',
        bgColor: s.primary,
        textColor: circleTextInk,
        fontSize: '10.5pt',
        align: 'left',
        accentDots: [s.secondary, s.primary],
      }),
      cardRow([
        {
          bg: outlineCardBg,
          borderColor: s.primary,
          radius: '18px',
          content: [
            p([txt(s.splitSummary, { color: bodyInk, fontSize: '9.5pt' })]),
            ...s.splitBullets.flatMap((b) => [
              p([txt(`• ${b.title}`, { bold: true, color: s.primary, fontSize: '10pt' })]),
              p([txt(b.body, { color: bodyInk, fontSize: '9.2pt' })]),
            ]),
          ],
        },
        {
          bg: 'transparent',
          radius: '18px',
          content: [svgSceneIllustration(s.scene, s.primary, s.secondary, outlineCardBg, ink)],
        },
      ]),
    ],
  ];

  /* Optional Slide 6 (PDF Page 9): Outer Amber-Framed 3 Solid Cards */
  if (s.framedTop && s.framedBottom && s.framedPill && s.framedCards) {
    slides.push([
      twoToneHeading(s.framedTop, s.framedBottom, {
        topColor: s.primary,
        bottomColor: ink,
      }),
      pillBadge(s.framedPill, {
        shape: 'pill',
        bgColor: s.primary,
        textColor: circleTextInk,
        fontSize: '10.5pt',
        align: 'left',
        accentDots: [s.secondary, s.primary],
      }),
      frameBox(
        s.secondary,
        cardRow(
          s.framedCards.map((fc) => ({
            bg: solidCardBg,
            ...(dark ? { borderColor: s.primary } : {}),
            radius: '16px',
            content: [
              p([txt(fc.title, { bold: true, color: solidCardTitle, fontSize: '11.5pt' })], 'center'),
              p([txt(fc.body, { color: solidCardBody, fontSize: '9.8pt' })], 'center'),
            ],
          }))
        )
      ),
    ]);
  }

  /* FINAL SLIDE: Terima Kasih / Closing (PDF Page 10) */
  slides.push([
    pillBadge(s.brand, {
      shape: 'outline-pill',
      bgColor: outlineCardBg,
      borderColor: s.primary,
      textColor: ink,
      fontSize: '10pt',
    }),
    {
      type: 'heading',
      attrs: { level: 1, textAlign: 'center' },
      content: [txt('TERIMA KASIH', { bold: true, color: ink, fontSize: '34pt' })],
    },
    pillBadge(s.closingPill, {
      shape: 'pill',
      bgColor: s.primary,
      textColor: circleTextInk,
      fontSize: '12pt',
    }),
    cardRow([
      {
        bg: outlineCardBg,
        borderColor: s.primary,
        radius: '9999px',
        content: [
          svgCircleBadge('globe', s.primary, circleTextInk),
          p([txt('Portal / Website:', { color: bodyInk, fontSize: '9pt' })], 'center'),
          p([txt(s.website, { bold: true, color: ink, fontSize: '10.5pt' })], 'center'),
        ],
      },
      {
        bg: outlineCardBg,
        borderColor: s.primary,
        radius: '9999px',
        content: [
          svgCircleBadge('mail', s.primary, circleTextInk),
          p([txt('Email Resmi:', { color: bodyInk, fontSize: '9pt' })], 'center'),
          p([txt(s.email, { bold: true, color: ink, fontSize: '10.5pt' })], 'center'),
        ],
      },
    ]),
  ]);

  return {
    id: s.id,
    name: s.name,
    category: s.category,
    tags: s.tags,
    pageColor: s.pageColor,
    accentColor: s.primary,
    decorTheme: s.decorTheme,
    aspectRatio: '16:9',
    transition: s.transition,
    slides,
  };
}

/* ============================================================================
 * 11 Unified Studio Templates (Pendidikan, Laporan Kerja, Bisnis, Editorial)
 * ========================================================================== */

export const SLIDE_DESIGN_TEMPLATES: SlideDesignTemplate[] = [
  composeTemplateDeck({
    id: 'pendidikan-akademik',
    name: 'Pendidikan',
    category: 'Pendidikan',
    tags: ['pendidikan', 'akademik', 'kuliah', 'kampus', 'bauhaus', 'biru'],
    pageColor: '#FFFFFF',
    primary: '#0B4FC4',
    secondary: '#F59E0B',
    decorTheme: 'bauhaus-cobalt',
    transition: 'fade',
    scene: 'academic',
    brand: 'FAKULTAS & KAJIAN ILMIAH',
    heroTop: 'PRESENTASI',
    heroBottom: 'PENDIDIKAN',
    heroPill: 'Menggali Potensi, Inovasi & Pengetahuan',
    author: 'Rosa Maria Aguado',
    date: '25 Februari 2026',
    introTop: 'PENGANTAR',
    introBottom: 'STUDI AKADEMIK',
    introPill: 'Fondasi untuk Keberhasilan Belajar',
    introText:
      'Pendidikan modern mengintegrasikan penguasaan teori ilmiah, penalaran analitis, serta penerapan teknologi digital agar setiap peserta didik siap menjawab tantangan dunia nyata.',
    cardsTop: 'STRATEGI',
    cardsBottom: 'PEMBELAJARAN EFEKTIF',
    cardsPill: 'Kiat untuk Meningkatkan Prestasi',
    outlinedCards: [
      {
        title: 'Manajemen Waktu',
        body: 'Menyusun ritme belajar konsisten dengan sasaran mingguan yang terukur.',
      },
      {
        title: 'Diskusi Kelompok',
        body: 'Mengasah daya kritis melalui pertukaran sudut pandang ilmiah lintas tim.',
      },
      {
        title: 'Evaluasi Mandiri',
        body: 'Mengukur capaian pemahaman materi secara berkala dan objektif.',
      },
    ],
    iconsTop: 'PENGEMBANGAN',
    iconsBottom: 'KETERAMPILAN ESENSIAL',
    iconsPill: 'Kompetensi untuk Dunia Akademik',
    iconCards: [
      {
        icon: 'brain',
        title: 'Berpikir Analitis',
        body: 'Menelaah data lapangan secara kritis sebelum menarik simpulan.',
      },
      {
        icon: 'atom',
        title: 'Komunikasi Ilmiah',
        body: 'Menyampaikan temuan riset dengan struktur terukur dan jelas.',
      },
      {
        icon: 'book',
        title: 'Penguasaan Teknologi',
        body: 'Memanfaatkan instrumen riset digital modern untuk akurasi data.',
      },
    ],
    splitTop: 'MANFAAT',
    splitBottom: 'PENDIDIKAN TINGGI',
    splitPill: 'Investasi Masa Depan yang Berharga',
    splitSummary:
      'Pengalaman belajar terstruktur membentuk kesiapan profesional sekaligus membangun jejaring keilmuan jangka panjang:',
    splitBullets: [
      {
        title: 'Jaringan Profesional',
        body: 'Kolaborasi aktif bersama dosen pembimbing, praktisi industri, dan peneliti.',
      },
      {
        title: 'Peningkatan Kualitas Diri',
        body: 'Membangun etika kerja tangguh serta kemampuan adaptasi berkelanjutan.',
      },
    ],
    framedTop: 'INOVASI DALAM',
    framedBottom: 'METODE PENGAJARAN',
    framedPill: 'Adaptasi Terhadap Perkembangan Modern',
    framedCards: [
      {
        title: 'Pembelajaran Interaktif',
        body: 'Sesi tanya jawab aktif yang mendorong partisipasi penuh mahasiswa.',
      },
      {
        title: 'Kurikulum Berbasis Proyek',
        body: 'Penyelesaian masalah nyata lapangan sebagai tolok ukur penguasaan.',
      },
      {
        title: 'Teknologi Digital',
        body: 'Simulasi interaktif dan perpustakaan data terbuka lintas perangkat.',
      },
    ],
    closingPill: 'Semoga presentasi ini memberikan wawasan berharga untuk Anda',
    website: 'www.kampus-cakrawala.ac.id',
    email: 'akademik@cakrawala.ac.id',
  }),

  composeTemplateDeck({
    id: 'kerja-eksekutif',
    name: 'Laporan Kerja',
    category: 'Kerja',
    tags: ['kerja', 'laporan', 'kinerja', 'kpi', 'evaluasi', 'kantor', 'tim'],
    pageColor: '#FFFFFF',
    primary: '#1D4ED8',
    secondary: '#F97316',
    decorTheme: 'executive-navy',
    transition: 'slide',
    scene: 'work',
    brand: 'DIVISI OPERASIONAL & STRATEGI',
    heroTop: 'EVALUASI',
    heroBottom: 'LAPORAN KERJA',
    heroPill: 'Capaian Target, Efisiensi & Rencana Aksi Tim',
    author: 'Tim Operasional Inti',
    date: 'Kuartal IV · 2026',
    introTop: 'RINGKASAN',
    introBottom: 'CAPAIAN KINERJA',
    introPill: 'Rekap Realisasi Sasaran Kuartal Berjalan',
    introText:
      'Sepanjang periode berjalan, seluruh unit kerja mencatat peningkatan ketepatan tenggat sebesar 96,4% dengan penghematan biaya koordinasi berkat pembaruan alur persetujuan dokumen.',
    cardsTop: 'HASIL UTAMA',
    cardsBottom: 'PENINGKATAN KINERJA',
    cardsPill: 'Tiga Indikator Keberhasilan Operasional',
    outlinedCards: [
      {
        title: '118% Target KPI',
        body: 'Melampaui sasaran proyek utama di empat divisi pelaksana.',
      },
      {
        title: '96,4% Tepat SLA',
        body: 'Proses serah terima laporan mingguan berjalan lebih cepat dan rapi.',
      },
      {
        title: 'Efisiensi 35%',
        body: 'Penurunan waktu tunggu peninjauan antar tim lintas fungsi.',
      },
    ],
    iconsTop: 'FOKUS PROGRAM',
    iconsBottom: 'PRIORITAS BERIKUTNYA',
    iconsPill: 'Pilar Eksekusi Kuartal Mendatang',
    iconCards: [
      {
        icon: 'chart',
        title: 'Monitoring Harian',
        body: 'Pantau kemajuan deliverables secara seragam di semua unit.',
      },
      {
        icon: 'target',
        title: 'Ketepatan Anggaran',
        body: 'Alokasi dana terarah hanya pada kegiatan bernilai tambah tinggi.',
      },
      {
        icon: 'shield',
        title: 'Mitigasi Risiko',
        body: 'Deteksi dini kendala pasokan sebelum berdampak pada tenggat.',
      },
    ],
    splitTop: 'RENCANA AKSI',
    splitBottom: 'LANGKAH STRATEGIS',
    splitPill: 'Koordinasi Tim Lintas Departemen',
    splitSummary:
      'Untuk menjaga momentum produktivitas di kuartal baru, tim menyepakati dua komitmen operasional:',
    splitBullets: [
      {
        title: 'Standarisasi Template Kerja',
        body: 'Menyatukan format laporan mingguan agar tinjauan direksi lebih cepat.',
      },
      {
        title: 'Sinkronisasi Mingguan 15 Menit',
        body: 'Fokus langsung pada penyelesaian hambatan dan penetapan PIC.',
      },
    ],
    framedTop: 'PETA JALAN',
    framedBottom: '90 HARI PERTAMA',
    framedPill: 'Jadwal Implementasi Terstruktur',
    framedCards: [
      {
        title: 'Bulan 01 · Audit',
        body: 'Penyelarasan target baru serta pembagian tanggung jawab tiap divisi.',
      },
      {
        title: 'Bulan 02 · Otomasi',
        body: 'Penerapan alur kerja digital untuk pelaporan real-time.',
      },
      {
        title: 'Bulan 03 · Evaluasi',
        body: 'Pengukuran dampak produktivitas sebelum ekspansi lanjutan.',
      },
    ],
    closingPill: 'Terima kasih atas dedikasi seluruh tim sepanjang kuartal ini',
    website: 'portal.perusahaan.co.id',
    email: 'operasional@perusahaan.co.id',
  }),

  composeTemplateDeck({
    id: 'kerja-sprint',
    name: 'Proyek & Sprint',
    category: 'Kerja',
    tags: ['kerja', 'proyek', 'sprint', 'engineering', 'produk', 'roadmap', 'gelap'],
    pageColor: '#0F172A',
    primary: '#06B6D4',
    secondary: '#10B981',
    decorTheme: 'obsidian-grid',
    transition: 'slide',
    darkMode: true,
    scene: 'engineering',
    brand: 'TIM PRODUK & REKAYASA',
    heroTop: 'LAPORAN SPRINT',
    heroBottom: 'RILIS PRODUK',
    heroPill: 'Kecepatan Eksekusi & Stabilitas Sistem Inti',
    author: 'Skuad Platform & Core',
    date: 'Sprint 15 · 2026',
    introTop: 'STATUS RILIS',
    introBottom: 'IKHTISAR SPRINT',
    introPill: 'Pencapaian Target Teknis Minggu Ini',
    introText:
      'Tim menyelesaikan 52 Story Points dengan zero regresi kritis. Latensi API rata-rata berhasil diturunkan ke 14 ms di persentil ke-95 melalui optimasi kueri serta caching bertingkat.',
    cardsTop: 'METRIK KUALITAS',
    cardsBottom: 'KINERJA INFRASTRUKTUR',
    cardsPill: 'Tolok Ukur Keandalan Produksi',
    outlinedCards: [
      {
        title: '99,98% Uptime',
        body: 'Ketersediaan layanan terjaga penuh selama periode puncak.',
      },
      {
        title: '14 ms Latensi',
        body: 'Pemrosesan data jauh lebih responsif di sisi pengguna.',
      },
      {
        title: '94% Test Coverage',
        body: 'Pengujian regresi otomatis berjalan pada setiap rilis.',
      },
    ],
    iconsTop: 'ARSITEKTUR',
    iconsBottom: 'MODUL TERBANGUN',
    iconsPill: 'Komponen Utama Versi Terbaru',
    iconCards: [
      {
        icon: 'rocket',
        title: 'Deploy Tanpa Jeda',
        body: 'Pembaruan sistem berjalan mulus tanpa gangguan sesi aktif.',
      },
      {
        icon: 'layers',
        title: 'Sinkronisasi Data',
        body: 'Kolaborasi antar perangkat diperbarui dalam hitungan milidetik.',
      },
      {
        icon: 'shield',
        title: 'Keamanan Akses',
        body: 'Validasi sesi terenkripsi dengan log audit terpusat.',
      },
    ],
    splitTop: 'ROADMAP RILIS',
    splitBottom: 'FASE BERIKUTNYA',
    splitPill: 'Kesiapan Menuju Peluncuran Umum',
    splitSummary:
      'Sebelum pengaktifan penuh ke seluruh pelanggan, tim menuntaskan validasi bertahap:',
    splitBullets: [
      {
        title: 'Canary Rollout 10%',
        body: 'Pemantauan langsung metrik performa pada kelompok pengguna awal.',
      },
      {
        title: 'Review Telemetri 48 Jam',
        body: 'Verifikasi konsumsi memori stabil sebelum rilis menyeluruh.',
      },
    ],
    closingPill: 'Seluruh modul siap diaktifkan pada siklus rilis berikutnya',
    website: 'status.aplikasi.id',
    email: 'engineering@aplikasi.id',
  }),

  composeTemplateDeck({
    id: 'kerja-proposal',
    name: 'Proposal Proyek',
    category: 'Kerja',
    tags: ['kerja', 'proposal', 'proyek', 'anggaran', 'klien', 'penawaran'],
    pageColor: '#FFFFFF',
    primary: '#1E40AF',
    secondary: '#0D9488',
    decorTheme: 'swiss-minimal',
    transition: 'fade',
    scene: 'work',
    brand: 'PENAWARAN RESMI MITRA',
    heroTop: 'PROPOSAL',
    heroBottom: 'IMPLEMENTASI',
    heroPill: 'Lingkup Pekerjaan, Jadwal & Estimasi Anggaran',
    author: 'Konsultan Solusi Digital',
    date: 'Maret 2026',
    introTop: 'LATAR BELAKANG',
    introBottom: 'TUJUAN PROYEK',
    introPill: 'Menjawab Kebutuhan Efisiensi Mitra',
    introText:
      'Proposal ini menyajikan rancangan terpadu selama 12 minggu untuk menyederhanakan proses administrasi, memangkas kesalahan input manual hingga 80%, dan menghadirkan kontrol dokumen yang terukur.',
    cardsTop: 'STRUKTUR FASE',
    cardsBottom: 'RUANG LINGKUP',
    cardsPill: 'Tiga Tahapan Pelaksanaan Pekerjaan',
    outlinedCards: [
      {
        title: 'Fase 01 · Desain',
        body: 'Pemetaan kebutuhan bisnis serta spesifikasi arsitektur final.',
      },
      {
        title: 'Fase 02 · Bangun',
        body: 'Pengembangan modul utama dan uji coba bersama tim mitra.',
      },
      {
        title: 'Fase 03 · Serah Terima',
        body: 'Pelatihan pengguna, dokumentasi penuh, dan dukungan pasca rilis.',
      },
    ],
    iconsTop: 'NILAI TAMBAH',
    iconsBottom: 'KEUNGGULAN SOLUSI',
    iconsPill: 'Manfaat Langsung Bagi Organisasi',
    iconCards: [
      {
        icon: 'target',
        title: 'Tepat Sasaran',
        body: 'Disesuaikan sepenuhnya dengan alur kerja unik di organisasi Anda.',
      },
      {
        icon: 'chart',
        title: 'ROI Terukur',
        body: 'Proyeksi penghematan biaya tercapai dalam 5 bulan operasional.',
      },
      {
        icon: 'shield',
        title: 'Garansi Pendampingan',
        body: 'Tim teknis siap mendampingi tim internal selama masa transisi.',
      },
    ],
    splitTop: 'ALOKASI INVESTASI',
    splitBottom: 'SKEMA ANGGARAN',
    splitPill: 'Transparansi Termin Pembayaran',
    splitSummary:
      'Pembayaran proyek dibagi secara adil berdasarkan pencapaian target tiap fase:',
    splitBullets: [
      {
        title: '25% Persetujuan Desain · 50% Tahap Pembangunan',
        body: 'Dicairkan hanya setelah berita acara serah terima fase disetujui.',
      },
      {
        title: '25% Peluncuran Penuh & Pelatihan',
        body: 'Dilengkapi jaminan pemeliharaan sistem selama 6 bulan penuh.',
      },
    ],
    closingPill: 'Kami siap memulai rapat kickoff sesuai jadwal kesepakatan',
    website: 'www.mitrasolusi.co.id',
    email: 'proposal@mitrasolusi.co.id',
  }),

  composeTemplateDeck({
    id: 'pendidikan-kuliah',
    name: 'Materi Kuliah',
    category: 'Pendidikan',
    tags: ['pendidikan', 'kuliah', 'silabus', 'mahasiswa', 'dosen', 'bahan ajar'],
    pageColor: '#FFFDF9',
    primary: '#B45309',
    secondary: '#0F766E',
    decorTheme: 'editorial-arch',
    transition: 'fade',
    scene: 'academic',
    brand: 'BAHAN AJAR PERKULIAHAN',
    heroTop: 'MODUL KULIAH',
    heroBottom: 'PERTEMUAN 04',
    heroPill: 'Pengantar Sistem & Kajian Teori Komparatif',
    author: 'Dr. Rina Kusuma, M.Si.',
    date: 'Semester Genap 2026',
    introTop: 'PENGANTAR',
    introBottom: 'CAPAIAN PEMBELAJARAN',
    introPill: 'Kompetensi yang Dikuasai Mahasiswa',
    introText:
      'Pertemuan ini membahas perbandingan kerangka teoretis klasik dan adaptif modern, serta bagaimana mahasiswa dapat menilai kecocokan masing-masing pendekatan terhadap studi kasus nyata.',
    cardsTop: 'POKOK BAHASAN',
    cardsBottom: 'STRUKTUR MATERI',
    cardsPill: 'Tiga Konsep Kunci Pertemuan Ini',
    outlinedCards: [
      {
        title: 'Fondasi Teori',
        body: 'Memahami prinsip dasar pembentuk sistem dari literatur klasik.',
      },
      {
        title: 'Studi Komparatif',
        body: 'Membandingkan kekuatan dan batasan model di konteks lokal.',
      },
      {
        title: 'Aplikasi Kasus',
        body: 'Menyusun argumen analitis berbasis bukti empiris terkini.',
      },
    ],
    iconsTop: 'METODE KELAS',
    iconsBottom: 'AKTIVITAS BELAJAR',
    iconsPill: 'Pendekatan Kolaboratif & Reflektif',
    iconCards: [
      {
        icon: 'book',
        title: 'Kajian Literatur',
        body: 'Menelaah dua artikel jurnal terindeks sebelum sesi tatap muka.',
      },
      {
        icon: 'compass',
        title: 'Pemetaan Masalah',
        body: 'Diskusi berpasangan merumuskan pertanyaan penelitian kritis.',
      },
      {
        icon: 'brain',
        title: 'Sintesis Mandiri',
        body: 'Merangkum temuan kunci menjadi esai singkat 500 kata.',
      },
    ],
    splitTop: 'TUGAS & DISKUSI',
    splitBottom: 'PANDUAN PERTEMUAN',
    splitPill: 'Ketentuan Penilaian Minggu Ini',
    splitSummary:
      'Mahasiswa diharapkan menyiapkan bahan diskusi kelompok sesuai panduan berikut:',
    splitBullets: [
      {
        title: 'Ringkasan Kritis Literatur',
        body: 'Dikumpulkan maksimal hari Jumat pukul 17.00 melalui portal kelas.',
      },
      {
        title: 'Presentasi Kelompok Bergilir',
        body: 'Setiap kelompok memaparkan studi kasus berdurasi 10 menit.',
      },
    ],
    closingPill: 'Silakan siapkan pertanyaan untuk sesi diskusi terbuka',
    website: 'elearning.kampus.ac.id',
    email: 'kuliah.sistem@kampus.ac.id',
  }),

  composeTemplateDeck({
    id: 'pendidikan-skripsi',
    name: 'Skripsi & Riset',
    category: 'Pendidikan',
    tags: ['pendidikan', 'skripsi', 'tesis', 'sidang', 'penelitian', 'hijau'],
    pageColor: '#FFFFFF',
    primary: '#047857',
    secondary: '#D97706',
    decorTheme: 'emerald-scholar',
    transition: 'slide',
    scene: 'policy',
    brand: 'SIDANG TUGAS AKHIR',
    heroTop: 'SEMINAR HASIL',
    heroBottom: 'SKRIPSI & RISET',
    heroPill: 'Metodologi Empiris, Pengujian Data & Simpulan',
    author: 'Kandidat Peneliti',
    date: 'Tahun Akademik 2026',
    introTop: 'BAB I',
    introBottom: 'LATAR BELAKANG',
    introPill: 'Urgensi & Kesenjangan Riset Saat Ini',
    introText:
      'Penelitian ini menguji pengaruh tata kelola sistem informasi terhadap efektivitas keputusan manajerial dengan melibatkan 240 responden tervalidasi menggunakan instrumen statistik berstandar.',
    cardsTop: 'BAB III',
    cardsBottom: 'DESAIN PENELITIAN',
    cardsPill: 'Validitas & Reliabilitas Instrumen Uji',
    outlinedCards: [
      {
        title: 'n = 240 Sampel',
        body: 'Pengambilan data acak berstrata dengan tingkat respons 95%.',
      },
      {
        title: 'Alpha = 0,89',
        body: 'Seluruh variabel penelitian terbukti reliabel di atas ambang batas.',
      },
      {
        title: 'p < 0,001',
        body: 'Hasil pengujian hipotesis menunjukkan signifikansi statistik kuat.',
      },
    ],
    iconsTop: 'BAB IV',
    iconsBottom: 'TEMUAN EMPIRIS',
    iconsPill: 'Pembuktian Tiga Hipotesis Utama',
    iconCards: [
      {
        icon: 'chart',
        title: 'Hipotesis 1 Diterima',
        body: 'Variabel X1 berkontribusi langsung positif terhadap kualitas proses.',
      },
      {
        icon: 'atom',
        title: 'Hipotesis 2 Diterima',
        body: 'Kesiapan tim memediasi hubungan antar variabel secara konsisten.',
      },
      {
        icon: 'target',
        title: 'R-Square 74%',
        body: 'Model penelitian mampu menjelaskan keragaman data dengan sangat baik.',
      },
    ],
    splitTop: 'BAB V',
    splitBottom: 'SIMPULAN & SARAN',
    splitPill: 'Implikasi Teoretis dan Praktis',
    splitSummary:
      'Hasil penelitian menawarkan kontribusi langsung bagi pengembangan ilmu maupun praktik:',
    splitBullets: [
      {
        title: 'Kontribusi Akademik',
        body: 'Menyajikan kerangka pengujian baru yang relevan dengan konteks lokal.',
      },
      {
        title: 'Rekomendasi Penelitian Lanjut',
        body: 'Studi longitudinal dapat dilakukan untuk menguji konsistensi jangka panjang.',
      },
    ],
    closingPill: 'Terima kasih kepada Bapak/Ibu Pembimbing dan Dewan Penguji',
    website: 'repository.universitas.ac.id',
    email: 'peneliti@universitas.ac.id',
  }),

  composeTemplateDeck({
    id: 'pendidikan-pelatihan',
    name: 'Pelatihan',
    category: 'Pendidikan',
    tags: ['pendidikan', 'pelatihan', 'workshop', 'training', 'kompetensi'],
    pageColor: '#F9FCF9',
    primary: '#15803D',
    secondary: '#EAB308',
    decorTheme: 'botanical-sage',
    transition: 'fade',
    scene: 'academic',
    brand: 'PROGRAM LOKAKARYA TERAPAN',
    heroTop: 'MODUL INTENSIF',
    heroBottom: 'PELATIHAN KERJA',
    heroPill: 'Simulasi Kasus Nyata & Penguasaan Keterampilan',
    author: 'Tim Fasilitator Kompetensi',
    date: 'Angkatan XI · 2026',
    introTop: 'TUJUAN SESI',
    introBottom: 'TARGET KOMPETENSI',
    introPill: 'Siap Diterapkan di Lingkungan Kerja',
    introText:
      'Pelatihan berdurasi satu hari ini menggabungkan 25% pengenalan kerangka kerja dan 75% simulasi langsung agar peserta mampu menyusun rancangan solusi secara mandiri setelah selesai.',
    cardsTop: 'SUSUNAN ACARA',
    cardsBottom: 'TAHAPAN LOKAKARYA',
    cardsPill: 'Tiga Sesi Aktif Sehari Penuh',
    outlinedCards: [
      {
        title: 'Sesi 1 · Pagi',
        body: 'Pemetaan akar masalah dan penetapan tujuan perubahan tim.',
      },
      {
        title: 'Sesi 2 · Siang',
        body: 'Praktik langsung menyusun purwarupa solusi bersama mentor.',
      },
      {
        title: 'Sesi 3 · Sore',
        body: 'Presentasi hasil kelompok dan penyusunan rencana aksi 30 hari.',
      },
    ],
    iconsTop: 'METODE',
    iconsBottom: 'PENDEKATAN PRAKTIS',
    iconsPill: 'Belajar Melalui Simulasi Langsung',
    iconCards: [
      {
        icon: 'compass',
        title: 'Studi Kasus Nyata',
        body: 'Menggunakan skenario tantangan riil yang umum terjadi di kantor.',
      },
      {
        icon: 'layers',
        title: 'Lembar Kerja Siap Pakai',
        body: 'Peserta membawa pulang templat siap pakai untuk tim masing-masing.',
      },
      {
        icon: 'brain',
        title: 'Umpan Balik Ahli',
        body: 'Tinjauan personal oleh fasilitator berpengalaman selama sesi.',
      },
    ],
    splitTop: 'PASCA PELATIHAN',
    splitBottom: 'TINDAK LANJUT',
    splitPill: 'Checklist Implementasi 30 Hari',
    splitSummary:
      'Untuk memastikan ilmu pelatihan terus berdampak di kantor masing-masing:',
    splitBullets: [
      {
        title: 'Terapkan Satu Alur Utama',
        body: 'Pilih satu proses harian yang paling sering menghambat tim minggu ini.',
      },
      {
        title: 'Sesi Evaluasi 14 Hari',
        body: 'Tinjauan singkat kemajuan peserta bersama mentor melalui panggilan daring.',
      },
    ],
    closingPill: 'Selamat berlatih dan sukses menerapkan hasil lokakarya',
    website: 'academy.cakrawala.id',
    email: 'pelatihan@cakrawala.id',
  }),

  composeTemplateDeck({
    id: 'bisnis-pitch',
    name: 'Bisnis & Startup',
    category: 'Bisnis',
    tags: ['bisnis', 'startup', 'pitch', 'investor', 'pendanaan', 'emas'],
    pageColor: '#0F172A',
    primary: '#F59E0B',
    secondary: '#38BDF8',
    decorTheme: 'amber-boardroom',
    transition: 'slide',
    darkMode: true,
    scene: 'growth',
    brand: 'INVESTOR PITCH DECK',
    heroTop: 'STRATEGI SKALA',
    heroBottom: 'BISNIS & STARTUP',
    heroPill: 'Peluang Pasar, Traksi Produk & Rencana Ekspansi',
    author: 'Dewan Pendiri',
    date: 'Putaran Pertumbuhan · 2026',
    introTop: 'PELUANG PASAR',
    introBottom: 'MASALAH & SOLUSI',
    introPill: 'Menjawab Kesenjangan Efisiensi Usaha',
    introText:
      'Perusahaan skala menengah masih kehilangan hingga 18 jam kerja per minggu akibat data yang tersebar. Platform kami menyatukan alur kerja inti dalam satu ekosistem cepat dan aman.',
    cardsTop: 'TRAKSI NYATA',
    cardsBottom: 'PERTUMBUHAN BISNIS',
    cardsPill: 'Metrik Kesehatan Pendapatan Berulang',
    outlinedCards: [
      {
        title: '3,2x Pertumbuhan',
        body: 'Peningkatan pendapatan berulang tahunan secara organik.',
      },
      {
        title: '128% Retensi',
        body: 'Pelanggan korporasi terus memperluas penggunaan tiap kuartal.',
      },
      {
        title: '4,6x LTV / CAC',
        body: 'Efisiensi akuisisi pelanggan dengan balik modal di bulan kelima.',
      },
    ],
    iconsTop: 'KEUNGGULAN',
    iconsBottom: 'MODEL BISNIS',
    iconsPill: 'Mengapa Pelanggan Memilih Kami',
    iconCards: [
      {
        icon: 'rocket',
        title: 'Onboarding < 48 Jam',
        body: 'Tim klien dapat langsung produktif tanpa migrasi teknis rumit.',
      },
      {
        icon: 'chart',
        title: 'Margin Kotor 81%',
        body: 'Struktur perangkat lunak efisien seiring bertambahnya skala.',
      },
      {
        icon: 'shield',
        title: 'Keamanan Enterprise',
        body: 'Standar audit akses dan enkripsi data siap sektor regulasi.',
      },
    ],
    splitTop: 'PENDANAAN',
    splitBottom: 'ALOKASI MODAL',
    splitPill: 'Peta Jalan 18 Bulan Mendatang',
    splitSummary:
      'Dana investasi difokuskan secara disiplin untuk mempercepat kepemimpinan pasar:',
    splitBullets: [
      {
        title: '45% Pengembangan Produk & Otomasi',
        body: 'Memperluas integrasi ERP dan kolaborasi dokumen real-time.',
      },
      {
        title: '35% Ekspansi Komersial & 20% Infrastruktur',
        body: 'Membuka kantor perwakilan regional dan sertifikasi keamanan.',
      },
    ],
    closingPill: 'Mari berdiskusi lebih lanjut mengenai kemitraan strategis',
    website: 'www.venture-cakrawala.id',
    email: 'founders@venture-cakrawala.id',
  }),

  composeTemplateDeck({
    id: 'bisnis-direksi',
    name: 'Laporan Direksi',
    category: 'Bisnis',
    tags: ['bisnis', 'direksi', 'board', 'keuangan', 'korporasi'],
    pageColor: '#FFFDF7',
    primary: '#B45309',
    secondary: '#1E293B',
    decorTheme: 'editorial-arch',
    transition: 'fade',
    scene: 'work',
    brand: 'RAPAT DIREKSI & KOMISARIS',
    heroTop: 'TINJAUAN EKSEKUTIF',
    heroBottom: 'LAPORAN DIREKSI',
    heroPill: 'Kinerja Keuangan, Tata Kelola & Keputusan Strategis',
    author: 'Direksi Utama & Keuangan',
    date: 'Tahun Buku 2026',
    introTop: 'IKHTISAR',
    introBottom: 'KEUANGAN KORPORASI',
    introPill: 'Pendapatan Konsolidasi Melampaui RKA',
    introText:
      'Pendapatan konsolidasi mencapai Rp 148,5 miliar atau tumbuh +16,4% dibanding target anggaran tahunan. Margin EBITDA terjaga kuat di angka 24,5% dengan arus kas bebas positif di seluruh unit.',
    cardsTop: 'KINERJA SEGMEN',
    cardsBottom: 'KONTRIBUSI USAHA',
    cardsPill: 'Realisasi Berdasarkan Lini Bisnis',
    outlinedCards: [
      {
        title: 'B2B Enterprise',
        body: 'Mencatat pertumbuhan tertinggi +11,2% di atas sasaran.',
      },
      {
        title: 'Layanan Terkelola',
        body: 'Kontrak jangka panjang menjaga kestabilan arus kas berulang.',
      },
      {
        title: 'Belanja Modal 91%',
        body: 'Realisasi investasi tepat sasaran sesuai prioritas dewan.',
      },
    ],
    iconsTop: 'TATA KELOLA',
    iconsBottom: 'KEPUTUSAN PRIORITAS',
    iconsPill: 'Tiga Resolusi Dewan Kuartal Baru',
    iconCards: [
      {
        icon: 'target',
        title: 'Otomasi Logistik',
        body: 'Persetujuan belanja modal modernisasi pusat distribusi utama.',
      },
      {
        icon: 'chart',
        title: 'Efisiensi Pasokan',
        body: 'Negosiasi ulang kontrak distribusi lintas wilayah sebesar 8%.',
      },
      {
        icon: 'shield',
        title: 'Audit Kepatuhan',
        body: 'Penyelarasan standar pengendalian internal dan keamanan data.',
      },
    ],
    splitTop: 'PROYEKSI',
    splitBottom: 'OUTLOOK TAHUN DEPAN',
    splitPill: 'Ketahanan Bisnis & Ekspansi Sehat',
    splitSummary:
      'Direksi menetapkan prinsip kehati-hatian dalam menjaga keseimbangan pertumbuhan:',
    splitBullets: [
      {
        title: 'Rasio Utang Konservatif',
        body: 'Memprioritaskan ekspansi dari kas internal dengan cadangan likuid 2,1x.',
      },
      {
        title: 'Kemitraan Strategis Regional',
        body: 'Menjajaki aliansi distribusi baru di lima kota pertumbuhan utama.',
      },
    ],
    closingPill: 'Terima kasih atas arahan dan kepercayaan Dewan Komisaris',
    website: 'ir.korporasi.co.id',
    email: 'sekretaris.perusahaan@korporasi.co.id',
  }),

  composeTemplateDeck({
    id: 'editorial-monograf',
    name: 'Kajian Kebijakan',
    category: 'Editorial',
    tags: ['editorial', 'kebijakan', 'kajian', 'riset', 'publik', 'merah'],
    pageColor: '#FAF8F5',
    primary: '#991B1B',
    secondary: '#D97706',
    decorTheme: 'monograph-ivory',
    transition: 'fade',
    scene: 'policy',
    brand: 'PUSAT KAJIAN STRATEGIS',
    heroTop: 'BRIEF KEBIJAKAN',
    heroBottom: 'KAJIAN REGULASI',
    heroPill: 'Sintesis Bukti & Rekomendasi Langkah Publik',
    author: 'Tim Analis Kebijakan',
    date: 'Edisi Khusus · 2026',
    introTop: 'RINGKASAN EKSEKUTIF',
    introBottom: 'KONTEKS MASALAH',
    introPill: 'Mengapa Reformasi Tata Kelola Dibutuhkan',
    introText:
      'Evaluasi lintas daerah menunjukkan bahwa tumpang tindih pelaporan administratif memperlambat realisasi layanan publik. Penyederhanaan standar berbasis bukti berpotensi menaikkan kepatuhan hingga 88%.',
    cardsTop: 'OPSI KEBIJAKAN',
    cardsBottom: 'EVALUASI SKENARIO',
    cardsPill: 'Perbandingan Biaya, Risiko & Kecepatan',
    outlinedCards: [
      {
        title: 'Skenario Status Quo',
        body: 'Biaya tetap rendah, namun kesenjangan layanan terus melebar.',
      },
      {
        title: 'Insentif + Standar',
        body: 'Dampak cepat dan berkelanjutan lewat dorongan kepatuhan bertahap.',
      },
      {
        title: 'Mandat Ketat Seketika',
        body: 'Beban administrasi tinggi berisiko memicu hambatan lapangan.',
      },
    ],
    iconsTop: 'REKOMENDASI',
    iconsBottom: 'PILAR IMPLEMENTASI',
    iconsPill: 'Tiga Langkah Prioritas Pembuat Aturan',
    iconCards: [
      {
        icon: 'compass',
        title: 'Masa Transisi 12 Bulan',
        body: 'Memberi waktu penyesuaian realistis bagi pelaku daerah.',
      },
      {
        icon: 'book',
        title: 'Pedoman Terbuka',
        body: 'Menyediakan templat baku dan panduan teknis yang mudah diakses.',
      },
      {
        icon: 'chart',
        title: 'Indikator Publik',
        body: 'Evaluasi kinerja berkala secara transparan lintas instansi.',
      },
    ],
    splitTop: 'PETA JALAN',
    splitBottom: 'TAHAP PENERAPAN',
    splitPill: 'Konsultasi Publik Hingga Adopsi Nasional',
    splitSummary:
      'Implementasi kebijakan diusulkan berlangsung secara bertahap dan partisipatif:',
    splitBullets: [
      {
        title: 'Konsultasi Pemangku & Uji Coba 3 Wilayah',
        body: 'Menjaring masukan pelaksana sebelum regulasi diberlakukan penuh.',
      },
      {
        title: 'Pemantauan Dampak Kuartalan',
        body: 'Penyesuaian aturan berdasar data nyata kepatuhan lapangan.',
      },
    ],
    closingPill: 'Naskah kajian lengkap tersedia pada lampiran resmi',
    website: 'kajian.institusi.or.id',
    email: 'redaksi@institusi.or.id',
  }),

  composeTemplateDeck({
    id: 'editorial-minimal',
    name: 'Minimalis',
    category: 'Editorial',
    tags: ['editorial', 'minimalis', 'swiss', 'bersih', 'modern', 'putih'],
    pageColor: '#FFFFFF',
    primary: '#111827',
    secondary: '#2563EB',
    decorTheme: 'swiss-minimal',
    transition: 'none',
    scene: 'growth',
    brand: 'STUDIO DESAIN & KOMUNIKASI',
    heroTop: 'PRESENTASI',
    heroBottom: 'MINIMALIS',
    heroPill: 'Kejelasan Gagasan, Ruang Bersih & Fokus Utama',
    author: 'Tim Kreatif & Strategi',
    date: 'Edisi Studio · 2026',
    introTop: 'FILOSOFI',
    introBottom: 'KOMUNIKASI JERNIH',
    introPill: 'Mengutamakan Inti Pesan Tanpa Kebisingan',
    introText:
      'Presentasi yang baik tidak membebani audiens dengan teks padat. Setiap slide dirancang hanya membawa satu gagasan pokok, tipografi tegas, serta ruang bernapas yang proporsional.',
    cardsTop: 'PRINSIP DASAR',
    cardsBottom: 'TIGA PILAR DESAIN',
    cardsPill: 'Standar Konsistensi Antar Halaman',
    outlinedCards: [
      {
        title: '01 · Kejelasan',
        body: 'Gunakan kalimat singkat yang langsung tertangkap dalam 3 detik.',
      },
      {
        title: '02 · Kontras',
        body: 'Pisahkan judul, subjudul, dan isi melalui skala ukuran yang tegas.',
      },
      {
        title: '03 · Keseimbangan',
        body: 'Sisakan ruang putih cukup agar mata audiens fokus pada data.',
      },
    ],
    iconsTop: 'PENERAPAN',
    iconsBottom: 'ELEMEN VISUAL',
    iconsPill: 'Struktur Serbaguna Lintas Kebutuhan',
    iconCards: [
      {
        icon: 'layers',
        title: 'Grid Proporsional',
        body: 'Menjaga keselarasan posisi kartu di seluruh rangkaian presentasi.',
      },
      {
        icon: 'target',
        title: 'Aksen Tunggal',
        body: 'Satu warna penekanan untuk menyorot kata kunci paling penting.',
      },
      {
        icon: 'book',
        title: 'Siap Cetak & Tayang',
        body: 'Terbaca tajam baik di layar besar maupun ekspor dokumen PDF.',
      },
    ],
    splitTop: 'RINGKASAN',
    splitBottom: 'AGENDA EKSEKUSI',
    splitPill: 'Kesederhanaan Membawa Kepercayaan',
    splitSummary:
      'Templat minimalis cocok untuk presentasi produk, pengenalan studio, maupun laporan ringkas:',
    splitBullets: [
      {
        title: 'Fleksibel untuk Berbagai Topik',
        body: 'Setiap blok kartu dapat langsung disunting sesuai kebutuhan materi Anda.',
      },
      {
        title: 'Bebas Distorsi Visual',
        body: 'Tata letak tetap rapi saat disajikan penuh melalui mode Play.',
      },
    ],
    closingPill: 'Terima kasih atas perhatian dan waktu yang telah diluangkan',
    website: 'www.studio-cakrawala.id',
    email: 'halo@studio-cakrawala.id',
  }),
];
