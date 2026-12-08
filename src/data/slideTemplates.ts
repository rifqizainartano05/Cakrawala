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

function escXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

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

function bullets(items: string[], color?: string, fontSize = '9.8pt'): JSONContent {
  return {
    type: 'bulletList',
    content: items.map((item) => ({
      type: 'listItem',
      content: [p(color ? [txt(item, { color, fontSize })] : [txt(item, { fontSize })])],
    })),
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
        fontSize: opts.topSize || '18pt',
      }),
      { type: 'hardBreak' },
      txt(bottomLine.toUpperCase(), {
        bold: true,
        color: opts.bottomColor,
        fontSize: opts.bottomSize || '20.5pt',
      }),
    ],
  };
}

function eyebrow(label: string, color: string, align: 'left' | 'center' = 'left'): JSONContent {
  return p([txt(label.toUpperCase(), { bold: true, color, fontSize: '8.8pt' })], align);
}

function h1(text: string, spec?: TextMarkSpec, align: 'left' | 'center' = 'left'): JSONContent {
  return {
    type: 'heading',
    attrs: { level: 1, textAlign: align },
    content: [txt(text, spec)],
  };
}

function h2(text: string, spec?: TextMarkSpec, align: 'left' | 'center' = 'left'): JSONContent {
  return {
    type: 'heading',
    attrs: { level: 2, textAlign: align },
    content: [txt(text, spec)],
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
            fontSize: opts.fontSize || '10pt',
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
          },
          content: cell.content,
        })),
      },
    ],
  };
}

function dataTable(
  headers: string[],
  rows: string[][],
  opts?: { headerBg?: string; headerText?: string; cellText?: string }
): JSONContent {
  return {
    type: 'table',
    content: [
      {
        type: 'tableRow',
        content: headers.map((h) => ({
          type: 'tableHeader',
          attrs: opts?.headerBg ? { backgroundColor: opts.headerBg } : undefined,
          content: [
            p([
              txt(h, {
                bold: true,
                fontSize: '9.5pt',
                ...(opts?.headerText ? { color: opts.headerText } : {}),
              }),
            ]),
          ],
        })),
      },
      ...rows.map((r) => ({
        type: 'tableRow',
        content: r.map((val, cIdx) => ({
          type: 'tableCell',
          content: [
            p([
              txt(val, {
                bold: cIdx === 0,
                fontSize: '9.3pt',
                ...(opts?.cellText ? { color: opts.cellText } : {}),
              }),
            ]),
          ],
        })),
      })),
    ],
  };
}

/* ============================================================================
 * Vector SVG Charts, Icons & Custom Diagrams
 * ========================================================================== */

function svgImg(
  svgMarkup: string,
  widthPct = '100%',
  align: 'left' | 'center' | 'right' = 'center',
  alt = 'Grafis visual slide'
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
  return svgImg(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 56 56"><circle cx="28" cy="28" r="26" fill="${circleBg}"/>${glyph}</svg>`,
    '44px',
    'center',
    icon
  );
}

function svgBarChart(opts: {
  title: string;
  subtitle: string;
  bars: Array<{ label: string; value: number; display: string; highlight?: boolean }>;
  bg: string;
  border: string;
  ink: string;
  muted: string;
  primary: string;
  accent: string;
}): JSONContent {
  const W = 400;
  const H = 192;
  const padX = 24;
  const plotTop = 52;
  const plotBottom = H - 30;
  const plotH = plotBottom - plotTop;
  const maxVal = Math.max(...opts.bars.map((b) => b.value), 1);
  const count = opts.bars.length;
  const plotW = W - padX * 2;
  const gap = 18;
  const barW = Math.floor((plotW - gap * (count - 1)) / count);

  const grid = [0.33, 0.66, 1]
    .map((f) => {
      const y = Math.round(plotBottom - f * plotH);
      return `<line x1="${padX}" y1="${y}" x2="${W - padX}" y2="${y}" stroke="${opts.border}" stroke-dasharray="3 3"/>`;
    })
    .join('');

  const bars = opts.bars
    .map((b, i) => {
      const h = Math.max(12, Math.round((b.value / maxVal) * (plotH - 12)));
      const x = padX + i * (barW + gap);
      const y = plotBottom - h;
      const fill = b.highlight ? opts.accent : opts.primary;
      return `
        <rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="5" fill="${fill}" fill-opacity="${b.highlight ? '1' : '0.82'}"/>
        <text x="${x + barW / 2}" y="${y - 5}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.5" font-weight="700" fill="${b.highlight ? opts.accent : opts.ink}">${escXml(b.display)}</text>
        <text x="${x + barW / 2}" y="${H - 11}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10" font-weight="600" fill="${opts.muted}">${escXml(b.label)}</text>
      `;
    })
    .join('');

  return svgImg(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">
      <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="12" fill="${opts.bg}" stroke="${opts.border}"/>
      <text x="${padX}" y="23" font-family="system-ui, sans-serif" font-size="12" font-weight="700" fill="${opts.ink}">${escXml(opts.title)}</text>
      <text x="${padX}" y="38" font-family="system-ui, sans-serif" font-size="9.5" fill="${opts.muted}">${escXml(opts.subtitle)}</text>
      ${grid}
      <line x1="${padX}" y1="${plotBottom}" x2="${W - padX}" y2="${plotBottom}" stroke="${opts.border}"/>
      ${bars}
    </svg>`,
    '100%',
    'center',
    opts.title
  );
}

function svgHBarChart(opts: {
  title: string;
  items: Array<{ label: string; pct: number; display: string; highlight?: boolean }>;
  bg: string;
  border: string;
  track: string;
  ink: string;
  primary: string;
  accent: string;
}): JSONContent {
  const W = 400;
  const H = 192;
  const rows = opts.items
    .map((it, i) => {
      const y = 52 + i * 33;
      const fillW = Math.round((Math.min(100, it.pct) / 100) * 340);
      return `
        <text x="24" y="${y}" font-family="system-ui, sans-serif" font-size="10.5" font-weight="600" fill="${opts.ink}">${escXml(it.label)}</text>
        <text x="364" y="${y}" text-anchor="end" font-family="system-ui, sans-serif" font-size="10.5" font-weight="800" fill="${it.highlight ? opts.accent : opts.primary}">${escXml(it.display)}</text>
        <rect x="24" y="${y + 6}" width="340" height="8" rx="4" fill="${opts.track}"/>
        <rect x="24" y="${y + 6}" width="${fillW}" height="8" rx="4" fill="${it.highlight ? opts.accent : opts.primary}"/>
      `;
    })
    .join('');

  return svgImg(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">
      <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="12" fill="${opts.bg}" stroke="${opts.border}"/>
      <text x="24" y="26" font-family="system-ui, sans-serif" font-size="12" font-weight="700" fill="${opts.ink}">${escXml(opts.title)}</text>
      ${rows}
    </svg>`,
    '100%',
    'center',
    opts.title
  );
}

function svgMetricRings(opts: {
  title: string;
  items: Array<{ label: string; sub: string; pct: number; display: string; color: string }>;
  bg: string;
  border: string;
  ink: string;
  muted: string;
  track: string;
}): JSONContent {
  const W = 400;
  const H = 192;
  const count = opts.items.length;
  const r = count === 3 ? 31 : 36;
  const circ = 2 * Math.PI * r;
  const colW = (W - 28) / count;

  const rings = opts.items
    .map((it, i) => {
      const cx = Math.round(14 + colW * i + colW / 2);
      const cy = 96;
      const filled = Math.max(0, Math.min(1, it.pct / 100)) * circ;
      return `
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${opts.track}" stroke-width="7.5"/>
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${it.color}" stroke-width="7.5" stroke-linecap="round" stroke-dasharray="${filled.toFixed(1)} ${circ.toFixed(1)}" transform="rotate(-90 ${cx} ${cy})"/>
        <text x="${cx}" y="${cy + 5}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13.5" font-weight="800" fill="${opts.ink}">${escXml(it.display)}</text>
        <text x="${cx}" y="${cy + r + 21}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.5" font-weight="700" fill="${opts.ink}">${escXml(it.label)}</text>
        <text x="${cx}" y="${cy + r + 34}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="9" fill="${opts.muted}">${escXml(it.sub)}</text>
      `;
    })
    .join('');

  return svgImg(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">
      <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="12" fill="${opts.bg}" stroke="${opts.border}"/>
      <text x="20" y="27" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" fill="${opts.ink}">${escXml(opts.title)}</text>
      <line x1="20" y1="39" x2="${W - 20}" y2="39" stroke="${opts.border}"/>
      ${rings}
    </svg>`,
    '100%',
    'center',
    opts.title
  );
}

function svgAreaTrend(opts: {
  title: string;
  badge: string;
  points: Array<{ label: string; value: number }>;
  bg: string;
  border: string;
  ink: string;
  muted: string;
  stroke: string;
  fillTint: string;
}): JSONContent {
  const W = 400;
  const H = 192;
  const left = 28;
  const right = W - 26;
  const top = 56;
  const bottom = H - 30;
  const spanX = right - left;
  const minV = Math.min(...opts.points.map((pt) => pt.value));
  const maxV = Math.max(...opts.points.map((pt) => pt.value));
  const range = Math.max(1, maxV - minV);

  const coords = opts.points.map((pt, i) => ({
    x: Math.round(left + (i / Math.max(1, opts.points.length - 1)) * spanX),
    y: Math.round(bottom - ((pt.value - minV) / range) * (bottom - top - 12) - 8),
    label: pt.label,
  }));

  const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ');
  const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${bottom} L ${coords[0].x} ${bottom} Z`;

  const dots = coords
    .map(
      (c, i) => `
      <circle cx="${c.x}" cy="${c.y}" r="${i === coords.length - 1 ? 5 : 3.5}" fill="${opts.bg}" stroke="${opts.stroke}" stroke-width="2.5"/>
      <text x="${c.x}" y="${H - 11}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="9.5" font-weight="600" fill="${opts.muted}">${escXml(c.label)}</text>
    `
    )
    .join('');

  return svgImg(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">
      <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="12" fill="${opts.bg}" stroke="${opts.border}"/>
      <text x="22" y="26" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" fill="${opts.ink}">${escXml(opts.title)}</text>
      <rect x="${W - 108}" y="12" width="88" height="20" rx="10" fill="${opts.fillTint}" stroke="${opts.stroke}" stroke-opacity="0.4"/>
      <text x="${W - 64}" y="25.5" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10" font-weight="700" fill="${opts.stroke}">${escXml(opts.badge)}</text>
      <line x1="${left}" y1="${bottom}" x2="${right}" y2="${bottom}" stroke="${opts.border}"/>
      <path d="${areaPath}" fill="${opts.fillTint}"/>
      <path d="${linePath}" fill="none" stroke="${opts.stroke}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      ${dots}
    </svg>`,
    '100%',
    'center',
    opts.title
  );
}

function svgMatrixQuad(opts: {
  title: string;
  quads: Array<{ tag: string; label: string; active?: boolean }>;
  bg: string;
  cardBg: string;
  border: string;
  ink: string;
  muted: string;
  accent: string;
  accentSoft: string;
}): JSONContent {
  const W = 400;
  const H = 192;
  const boxW = 172;
  const boxH = 64;
  const pos = [
    { x: 20, y: 42 },
    { x: 208, y: 42 },
    { x: 20, y: 114 },
    { x: 208, y: 114 },
  ];
  const cells = opts.quads
    .slice(0, 4)
    .map((q, i) => {
      const p0 = pos[i];
      const active = Boolean(q.active);
      return `
        <rect x="${p0.x}" y="${p0.y}" width="${boxW}" height="${boxH}" rx="8" fill="${active ? opts.accentSoft : opts.cardBg}" stroke="${active ? opts.accent : opts.border}" stroke-width="${active ? 1.5 : 1}"/>
        <text x="${p0.x + 12}" y="${p0.y + 21}" font-family="system-ui, sans-serif" font-size="9" font-weight="700" fill="${active ? opts.accent : opts.muted}">${escXml(q.tag.toUpperCase())}</text>
        <text x="${p0.x + 12}" y="${p0.y + 42}" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" fill="${opts.ink}">${escXml(q.label)}</text>
      `;
    })
    .join('');

  return svgImg(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">
      <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="12" fill="${opts.bg}" stroke="${opts.border}"/>
      <text x="20" y="25" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" fill="${opts.ink}">${escXml(opts.title)}</text>
      ${cells}
    </svg>`,
    '100%',
    'center',
    opts.title
  );
}

function svgRoadmapTimeline(opts: {
  steps: Array<{ phase: string; title: string; detail: string }>;
  bg: string;
  cardBg: string;
  border: string;
  ink: string;
  muted: string;
  accent: string;
}): JSONContent {
  const W = 760;
  const H = 148;
  const pad = 16;
  const count = opts.steps.length;
  const gap = 16;
  const cardW = Math.floor((W - pad * 2 - gap * (count - 1)) / count);
  const trackY = 22;

  const items = opts.steps
    .map((s, idx) => {
      const x = pad + idx * (cardW + gap);
      const cx = x + 18;
      return `
        <circle cx="${cx}" cy="${trackY}" r="11" fill="${opts.accent}"/>
        <text x="${cx}" y="${trackY + 4}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10" font-weight="800" fill="#FFFFFF">${idx + 1}</text>
        <rect x="${x}" y="42" width="${cardW}" height="92" rx="10" fill="${opts.cardBg}" stroke="${opts.border}"/>
        <rect x="${x}" y="42" width="${cardW}" height="4" rx="2" fill="${opts.accent}"/>
        <text x="${x + 14}" y="66" font-family="system-ui, sans-serif" font-size="9" font-weight="700" fill="${opts.accent}">${escXml(s.phase.toUpperCase())}</text>
        <text x="${x + 14}" y="87" font-family="system-ui, sans-serif" font-size="12.5" font-weight="700" fill="${opts.ink}">${escXml(s.title)}</text>
        <text x="${x + 14}" y="109" font-family="system-ui, sans-serif" font-size="10" fill="${opts.muted}">${escXml(s.detail)}</text>
      `;
    })
    .join('');

  return svgImg(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">
      <rect width="${W}" height="${H}" rx="12" fill="${opts.bg}"/>
      <line x1="${pad + 18}" y1="${trackY}" x2="${W - pad - cardW + 18}" y2="${trackY}" stroke="${opts.border}" stroke-width="2"/>
      ${items}
    </svg>`,
    '100%',
    'center',
    'Peta jalan pelaksanaan'
  );
}

function svgHeroGraphic(opts: {
  motif: 'cad' | 'arch' | 'modular' | 'swiss';
  bg: string;
  primary: string;
  accent: string;
  ink: string;
  border: string;
}): JSONContent {
  const W = 400;
  const H = 192;
  let inner = '';

  if (opts.motif === 'cad') {
    inner = `
      <line x1="138" y1="58" x2="222" y2="58" stroke="${opts.primary}" stroke-width="2" stroke-dasharray="4 3"/>
      <line x1="138" y1="132" x2="222" y2="132" stroke="${opts.accent}" stroke-width="2"/>
      <line x1="296" y1="84" x2="296" y2="108" stroke="${opts.primary}" stroke-width="2"/>
      <rect x="20" y="30" width="122" height="54" rx="8" fill="#0F172A" stroke="${opts.primary}" stroke-width="1.5"/>
      <text x="34" y="52" font-family="system-ui, sans-serif" font-size="9" font-weight="700" fill="${opts.primary}">GATEWAY INTI</text>
      <text x="34" y="70" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" fill="${opts.ink}">API Core v4</text>
      <rect x="220" y="30" width="160" height="54" rx="8" fill="#0F172A" stroke="${opts.border}" stroke-width="1.5"/>
      <text x="234" y="52" font-family="system-ui, sans-serif" font-size="9" font-weight="700" fill="${opts.accent}">KETERSEDIAAN</text>
      <text x="234" y="70" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" fill="${opts.ink}">99,98% Uptime</text>
      <rect x="20" y="106" width="122" height="54" rx="8" fill="#0F172A" stroke="${opts.border}" stroke-width="1.5"/>
      <text x="34" y="128" font-family="system-ui, sans-serif" font-size="9" font-weight="700" fill="${opts.primary}">KECEPATAN</text>
      <text x="34" y="146" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" fill="${opts.ink}">14 ms p95</text>
      <rect x="220" y="106" width="160" height="54" rx="8" fill="#0F172A" stroke="${opts.accent}" stroke-width="1.5"/>
      <text x="234" y="128" font-family="system-ui, sans-serif" font-size="9" font-weight="700" fill="${opts.accent}">STABILITAS</text>
      <text x="234" y="146" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" fill="${opts.ink}">0 Regresi Kritis</text>
    `;
  } else if (opts.motif === 'arch') {
    inner = `
      <rect x="20" y="20" width="212" height="152" rx="12" fill="#FFFFFF" stroke="${opts.border}"/>
      <path d="M 48 172 L 48 92 A 78 78 0 0 1 204 92 L 204 172 Z" fill="${opts.primary}" fill-opacity="0.14"/>
      <path d="M 74 172 L 74 106 A 52 52 0 0 1 178 106 L 178 172 Z" fill="${opts.primary}"/>
      <circle cx="126" cy="126" r="18" fill="${opts.accent}"/>
      <rect x="248" y="20" width="132" height="70" rx="10" fill="#FFFFFF" stroke="${opts.border}"/>
      <text x="262" y="48" font-family="system-ui, sans-serif" font-size="20" font-weight="800" fill="${opts.primary}">01–14</text>
      <text x="262" y="68" font-family="system-ui, sans-serif" font-size="9.5" font-weight="600" fill="${opts.ink}">Pertemuan Kelas</text>
      <rect x="248" y="102" width="132" height="70" rx="10" fill="${opts.primary}"/>
      <text x="262" y="132" font-family="system-ui, sans-serif" font-size="17" font-weight="800" fill="#FFFFFF">3 SKS</text>
      <text x="262" y="152" font-family="system-ui, sans-serif" font-size="9.5" fill="#FED7AA">Kajian &amp; Praktik</text>
    `;
  } else if (opts.motif === 'modular') {
    inner = `
      <rect x="20" y="20" width="106" height="152" rx="10" fill="#FFFFFF" stroke="${opts.border}"/>
      <rect x="34" y="114" width="78" height="44" rx="6" fill="${opts.primary}"/>
      <rect x="34" y="74" width="78" height="32" rx="6" fill="${opts.accent}"/>
      <rect x="34" y="34" width="78" height="32" rx="6" fill="${opts.border}"/>
      <text x="42" y="140" font-family="system-ui, sans-serif" font-size="10.5" font-weight="700" fill="#FFFFFF">TAHAP 1–3</text>
      <rect x="140" y="20" width="240" height="70" rx="10" fill="#FFFFFF" stroke="${opts.border}"/>
      <text x="156" y="46" font-family="system-ui, sans-serif" font-size="9.5" font-weight="700" fill="${opts.primary}">KOMPOSISI SESI</text>
      <rect x="156" y="58" width="144" height="10" rx="5" fill="${opts.primary}"/>
      <rect x="306" y="58" width="58" height="10" rx="5" fill="${opts.accent}"/>
      <rect x="140" y="102" width="240" height="70" rx="10" fill="${opts.primary}"/>
      <text x="156" y="128" font-family="system-ui, sans-serif" font-size="9.5" font-weight="700" fill="#DCFCE7">TARGET KELUARAN</text>
      <text x="156" y="150" font-family="system-ui, sans-serif" font-size="13.5" font-weight="800" fill="#FFFFFF">1 Purwarupa Kerja Nyata</text>
    `;
  } else {
    inner = `
      <rect x="20" y="20" width="170" height="152" fill="#FFFFFF" stroke="${opts.border}"/>
      <rect x="20" y="20" width="170" height="6" fill="${opts.primary}"/>
      <text x="36" y="58" font-family="system-ui, sans-serif" font-size="26" font-weight="800" fill="${opts.ink}">01</text>
      <line x1="36" y1="74" x2="174" y2="74" stroke="${opts.border}"/>
      <text x="36" y="98" font-family="system-ui, sans-serif" font-size="10" font-weight="700" fill="${opts.accent}">STRUKTUR SWISS GRID</text>
      <text x="36" y="118" font-family="system-ui, sans-serif" font-size="9.5" fill="#64748B">Tipografi Tegas</text>
      <text x="36" y="136" font-family="system-ui, sans-serif" font-size="9.5" fill="#64748B">Ruang Putih Seimbang</text>
      <rect x="206" y="20" width="174" height="70" fill="${opts.ink}"/>
      <text x="222" y="48" font-family="system-ui, sans-serif" font-size="9.5" font-weight="700" fill="#94A3B8">KANVAS</text>
      <text x="222" y="72" font-family="system-ui, sans-serif" font-size="17" font-weight="800" fill="#FFFFFF">16 : 9 Studio</text>
      <rect x="206" y="102" width="174" height="70" fill="${opts.accent}"/>
      <text x="222" y="130" font-family="system-ui, sans-serif" font-size="9.5" font-weight="700" fill="#DBEAFE">PRINSIP INTI</text>
      <text x="222" y="152" font-family="system-ui, sans-serif" font-size="13" font-weight="800" fill="#FFFFFF">Fokus Tanpa Noise</text>
    `;
  }

  return svgImg(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">
      <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="12" fill="${opts.bg}" stroke="${opts.border}"/>
      ${inner}
    </svg>`,
    '100%',
    'center',
    'Grafis utama'
  );
}

/* ============================================================================
 * 11 Distinct, Content-Rich Studio Templates
 * ========================================================================== */

export const SLIDE_DESIGN_TEMPLATES: SlideDesignTemplate[] = [
  /* -------------------------------------------------------------------------
   * 1. PENDIDIKAN (Signature Bauhaus Cobalt & Amber · 6 Dense Slides)
   * ----------------------------------------------------------------------- */
  {
    id: 'pendidikan-akademik',
    name: 'Pendidikan',
    category: 'Pendidikan',
    tags: ['pendidikan', 'akademik', 'kuliah', 'kampus', 'bauhaus', 'biru'],
    pageColor: '#FFFFFF',
    accentColor: '#0B4FC4',
    decorTheme: 'bauhaus-cobalt',
    aspectRatio: '16:9',
    transition: 'fade',
    slides: [
      [
        pillBadge('FAKULTAS & KAJIAN ILMIAH · 2026', {
          shape: 'outline-pill',
          bgColor: '#FFFFFF',
          borderColor: '#0B4FC4',
          textColor: '#0F172A',
          fontSize: '9.5pt',
        }),
        twoToneHeading('PRESENTASI', 'PENDIDIKAN', {
          topColor: '#0B4FC4',
          bottomColor: '#0F172A',
          topSize: '23pt',
          bottomSize: '33pt',
          align: 'center',
        }),
        pillBadge('Menggali Potensi, Inovasi Riset & Pengetahuan Terapan', {
          shape: 'pill',
          bgColor: '#0B4FC4',
          textColor: '#FFFFFF',
          fontSize: '11.5pt',
        }),
        cardRow([
          {
            bg: '#FFFFFF',
            borderColor: '#0B4FC4',
            radius: '9999px',
            content: [
              p([txt('Disusun oleh:', { color: '#475569', fontSize: '8.8pt' })], 'center'),
              p([txt('Rosa Maria Aguado & Tim', { bold: true, color: '#0F172A', fontSize: '10.5pt' })], 'center'),
            ],
          },
          {
            bg: '#FFFFFF',
            borderColor: '#0B4FC4',
            radius: '9999px',
            content: [
              p([txt('Tanggal & Periode:', { color: '#475569', fontSize: '8.8pt' })], 'center'),
              p([txt('25 Februari 2026 · Semester Genap', { bold: true, color: '#0F172A', fontSize: '10.5pt' })], 'center'),
            ],
          },
        ]),
      ],
      [
        twoToneHeading('PENGANTAR', 'STUDI AKADEMIK', {
          topColor: '#0B4FC4',
          bottomColor: '#0F172A',
        }),
        pillBadge('Fondasi untuk Keberhasilan Belajar & Riset', {
          shape: 'pill',
          bgColor: '#0B4FC4',
          textColor: '#FFFFFF',
          fontSize: '10pt',
          align: 'left',
          accentDots: ['#F59E0B', '#0B4FC4'],
        }),
        cardRow([
          {
            bg: '#F8FAFC',
            borderColor: '#DBEAFE',
            radius: '14px',
            content: [
              p([txt('Pilar Transformasi Kurikulum', { bold: true, color: '#0B4FC4', fontSize: '11pt' })]),
              bullets([
                'Mengaitkan teori mutakhir langsung dengan studi kasus nyata di lapangan.',
                'Pendampingan formatif mingguan menurunkan kesenjangan pemahaman kelas.',
                'Kolaborasi tim lintas disiplin mempercepat sintesis laporan ilmiah.',
              ]),
            ],
          },
          {
            bg: '#FFFFFF',
            borderColor: '#0B4FC4',
            radius: '14px',
            content: [
              svgHBarChart({
                title: 'Indeks Capaian Evaluasi Kelas',
                items: [
                  { label: 'Pemahaman Konseptual', pct: 92, display: '92%', highlight: true },
                  { label: 'Praktik Studi Kasus', pct: 88, display: '88%' },
                  { label: 'Kolaborasi Riset Tim', pct: 85, display: '85%' },
                  { label: 'Ujian & Tugas Akhir', pct: 90, display: '90%', highlight: true },
                ],
                bg: '#FFFFFF',
                border: '#E2E8F0',
                track: '#EFF6FF',
                ink: '#0F172A',
                primary: '#0B4FC4',
                accent: '#F59E0B',
              }),
            ],
          },
        ]),
      ],
      [
        twoToneHeading('STRATEGI', 'PEMBELAJARAN EFEKTIF', {
          topColor: '#0B4FC4',
          bottomColor: '#0F172A',
        }),
        pillBadge('Kiat Praktis Meningkatkan Prestasi Mahasiswa', {
          shape: 'pill',
          bgColor: '#0B4FC4',
          textColor: '#FFFFFF',
          fontSize: '10pt',
          align: 'left',
          accentDots: ['#F59E0B', '#0B4FC4'],
        }),
        cardRow([
          {
            bg: '#FFFFFF',
            borderColor: '#0B4FC4',
            radius: '16px',
            content: [
              p([txt('Manajemen Waktu', { bold: true, color: '#0B4FC4', fontSize: '11.5pt' })], 'center'),
              bullets([
                'Blok fokus 90 menit untuk riset dan telaah literatur utama.',
                'Sasaran capaian mingguan terukur di portal akademik.',
              ]),
            ],
          },
          {
            bg: '#FFFFFF',
            borderColor: '#0B4FC4',
            radius: '16px',
            content: [
              p([txt('Diskusi Kelompok', { bold: true, color: '#0B4FC4', fontSize: '11.5pt' })], 'center'),
              bullets([
                'Menguji ketajaman argumen lewat bedah kasus berpasangan.',
                'Rotasi peran pemimpin sesi agar seluruh anggota aktif.',
              ]),
            ],
          },
          {
            bg: '#FFFFFF',
            borderColor: '#0B4FC4',
            radius: '16px',
            content: [
              p([txt('Evaluasi Mandiri', { bold: true, color: '#0B4FC4', fontSize: '11.5pt' })], 'center'),
              bullets([
                'Refleksi mingguan terhadap kelemahan konsep yang perlu diulang.',
                'Latihan kuis diagnostik sebelum evaluasi tengah semester.',
              ]),
            ],
          },
        ]),
      ],
      [
        twoToneHeading('PENGEMBANGAN', 'KETERAMPILAN ESENSIAL', {
          topColor: '#0B4FC4',
          bottomColor: '#0F172A',
        }),
        pillBadge('Kompetensi Kunci Dunia Akademik & Riset', {
          shape: 'pill',
          bgColor: '#0B4FC4',
          textColor: '#FFFFFF',
          fontSize: '10pt',
          align: 'left',
          accentDots: ['#F59E0B', '#0B4FC4'],
        }),
        cardRow([
          {
            bg: '#0B4FC4',
            radius: '18px',
            content: [
              svgCircleBadge('brain', '#F59E0B', '#0F172A'),
              p([txt('Berpikir Analitis', { bold: true, color: '#FFFFFF', fontSize: '11pt' })], 'center'),
              p([txt('Menelaah keabsahan bukti empiris serta memetakan asumsi sebelum menyimpulkan.', { color: '#EFF6FF', fontSize: '9.5pt' })], 'center'),
            ],
          },
          {
            bg: '#0B4FC4',
            radius: '18px',
            content: [
              svgCircleBadge('atom', '#F59E0B', '#0F172A'),
              p([txt('Komunikasi Ilmiah', { bold: true, color: '#FFFFFF', fontSize: '11pt' })], 'center'),
              p([txt('Menyusun makalah, grafik, dan paparan sidang secara terstruktur bagi audiens.', { color: '#EFF6FF', fontSize: '9.5pt' })], 'center'),
            ],
          },
          {
            bg: '#0B4FC4',
            radius: '18px',
            content: [
              svgCircleBadge('book', '#F59E0B', '#0F172A'),
              p([txt('Teknologi Riset', { bold: true, color: '#FFFFFF', fontSize: '11pt' })], 'center'),
              p([txt('Menguasai manajemen sitasi, olah data statistik, dan publikasi ilmiah terbuka.', { color: '#EFF6FF', fontSize: '9.5pt' })], 'center'),
            ],
          },
        ]),
      ],
      [
        twoToneHeading('INOVASI DALAM', 'METODE PENGAJARAN', {
          topColor: '#0B4FC4',
          bottomColor: '#0F172A',
        }),
        pillBadge('Adaptasi Kurikulum Terhadap Perkembangan Modern', {
          shape: 'pill',
          bgColor: '#0B4FC4',
          textColor: '#FFFFFF',
          fontSize: '10pt',
          align: 'left',
          accentDots: ['#F59E0B', '#0B4FC4'],
        }),
        frameBox(
          '#F59E0B',
          cardRow([
            {
              bg: '#0B4FC4',
              radius: '14px',
              content: [
                p([txt('Pembelajaran Interaktif', { bold: true, color: '#FFFFFF', fontSize: '11pt' })], 'center'),
                p([txt('Sesi simulasi debat dan pemecahan kasus langsung di kelas dua arah.', { color: '#EFF6FF', fontSize: '9.5pt' })], 'center'),
              ],
            },
            {
              bg: '#0B4FC4',
              radius: '14px',
              content: [
                p([txt('Berbasis Proyek Nyata', { bold: true, color: '#FFFFFF', fontSize: '11pt' })], 'center'),
                p([txt('Keluaran akhir berupa karya teruji yang relevan dengan kebutuhan mitra.', { color: '#EFF6FF', fontSize: '9.5pt' })], 'center'),
              ],
            },
            {
              bg: '#0B4FC4',
              radius: '14px',
              content: [
                p([txt('Repositori Digital', { bold: true, color: '#FFFFFF', fontSize: '11pt' })], 'center'),
                p([txt('Akses modul terbuka, dataset contoh, dan rekaman praktikum 24 jam.', { color: '#EFF6FF', fontSize: '9.5pt' })], 'center'),
              ],
            },
          ])
        ),
      ],
      [
        pillBadge('FAKULTAS & KAJIAN ILMIAH', {
          shape: 'outline-pill',
          bgColor: '#FFFFFF',
          borderColor: '#0B4FC4',
          textColor: '#0F172A',
          fontSize: '9.5pt',
        }),
        h1('TERIMA KASIH', { bold: true, color: '#0F172A', fontSize: '32pt' }, 'center'),
        pillBadge('Semoga presentasi ini memberikan wawasan berharga untuk studi Anda', {
          shape: 'pill',
          bgColor: '#0B4FC4',
          textColor: '#FFFFFF',
          fontSize: '11.5pt',
        }),
        cardRow([
          {
            bg: '#FFFFFF',
            borderColor: '#0B4FC4',
            radius: '9999px',
            content: [
              svgCircleBadge('globe', '#0B4FC4', '#FFFFFF'),
              p([txt('Portal Akademik:', { color: '#475569', fontSize: '8.5pt' })], 'center'),
              p([txt('www.kampus-cakrawala.ac.id', { bold: true, color: '#0F172A', fontSize: '10pt' })], 'center'),
            ],
          },
          {
            bg: '#FFFFFF',
            borderColor: '#0B4FC4',
            radius: '9999px',
            content: [
              svgCircleBadge('mail', '#0B4FC4', '#FFFFFF'),
              p([txt('Korespondensi:', { color: '#475569', fontSize: '8.5pt' })], 'center'),
              p([txt('akademik@cakrawala.ac.id', { bold: true, color: '#0F172A', fontSize: '10pt' })], 'center'),
            ],
          },
        ]),
      ],
    ],
  },

  /* -------------------------------------------------------------------------
   * 2. LAPORAN KERJA (Executive Asymmetric Split · Royal Indigo + Coral)
   * ----------------------------------------------------------------------- */
  {
    id: 'kerja-eksekutif',
    name: 'Laporan Kerja',
    category: 'Kerja',
    tags: ['kerja', 'laporan', 'kinerja', 'kpi', 'evaluasi', 'kantor', 'tim'],
    pageColor: '#FFFFFF',
    accentColor: '#1D4ED8',
    decorTheme: 'executive-navy',
    aspectRatio: '16:9',
    transition: 'slide',
    slides: [
      [
        cardRow([
          {
            bg: '#FFFFFF',
            borderColor: '#E2E8F0',
            radius: '14px',
            content: [
              eyebrow('LAPORAN EKSEKUTIF · KUARTAL IV', '#F97316'),
              h1('Evaluasi Kinerja & Rencana Aksi Tim', { color: '#0F172A', fontSize: '21pt' }),
              p([
                txt(
                  'Rekap realisasi KPI lintas divisi, efisiensi operasional, serta prioritas eksekusi kuartal baru.',
                  { color: '#475569', fontSize: '10pt' }
                ),
              ]),
              p([txt('Divisi Operasional & Strategi · Desember 2026', { bold: true, color: '#1D4ED8', fontSize: '9.5pt' })]),
            ],
          },
          {
            bg: '#1D4ED8',
            radius: '14px',
            content: [
              eyebrow('IKHTISAR CAPAIAN', '#FDBA74'),
              h2('118% Target Tercapai', { color: '#FFFFFF', fontSize: '20pt' }),
              bullets(
                [
                  'Ketepatan SLA pengerjaan: 96,4% selesai sesuai jadwal',
                  'Efisiensi biaya koordinasi: Rp 420 Juta terselamatkan',
                  'Skor kepuasan kolaborasi internal: 4,7 / 5,0',
                ],
                '#EFF6FF',
                '9.8pt'
              ),
            ],
          },
        ]),
      ],
      [
        eyebrow('PERBANDINGAN ANTAR DIVISI', '#1D4ED8'),
        h2('Realisasi Target Departemen Kuartal Ini', { color: '#0F172A' }),
        cardRow([
          {
            bg: '#FFFFFF',
            borderColor: '#CBD5E1',
            radius: '12px',
            content: [
              svgBarChart({
                title: 'Capaian KPI per Divisi (%)',
                subtitle: 'Dibandingkan target dasar 100%',
                bars: [
                  { label: 'Produk', value: 112, display: '112%', highlight: true },
                  { label: 'Ops', value: 104, display: '104%' },
                  { label: 'Komersial', value: 98, display: '98%' },
                  { label: 'Layanan', value: 109, display: '109%', highlight: true },
                ],
                bg: '#F8FAFC',
                border: '#E2E8F0',
                ink: '#0F172A',
                muted: '#64748B',
                primary: '#64748B',
                accent: '#1D4ED8',
              }),
            ],
          },
          {
            bg: '#F8FAFC',
            borderColor: '#E2E8F0',
            radius: '12px',
            content: [
              p([txt('Sorotan Peningkatan Proses', { bold: true, color: '#1D4ED8', fontSize: '11pt' })]),
              bullets([
                'Otomasi alur persetujuan memangkas waktu tunggu 42%.',
                'Tim Produk dan Layanan melampaui ambang kepuasan pengguna.',
                'Standar pelaporan mingguan terpusat diadopsi 4 divisi utama.',
                'Fokus berikutnya: konsolidasi vendor logistik antar wilayah.',
              ]),
            ],
          },
        ]),
      ],
      [
        eyebrow('MANAJEMEN RISIKO & TINDAK LANJUT', '#1D4ED8'),
        h2('Evaluasi Hambatan & Langkah Mitigasi', { color: '#0F172A' }),
        dataTable(
          ['Area Kerja', 'Kendala Teridentifikasi', 'Tindakan Perbaikan', 'PIC'],
          [
            ['Operasional', 'Antrean revisi lintas divisi', 'Standar template terpusat', 'Kepala Ops'],
            ['Data & Sistem', 'Sinkronisasi laporan tertunda', 'Pipeline otomatis terjadwal', 'Tim Data'],
            ['Kemitraan', 'Review kontrak di atas 3 hari', 'SLA tinjauan maksimal 48 jam', 'Legal'],
            ['SDM', 'Beban puncak akhir kuartal', 'Rotasi dukungan lintas unit', 'HRBP'],
          ],
          { headerBg: '#1D4ED8', headerText: '#FFFFFF' }
        ),
        pillBadge('Seluruh rencana mitigasi ditinjau setiap Senin pada rapat sinkronisasi mingguan', {
          shape: 'outline-pill',
          bgColor: '#EFF6FF',
          borderColor: '#1D4ED8',
          textColor: '#1D4ED8',
          fontSize: '9.3pt',
        }),
      ],
      [
        eyebrow('STRATEGI KUARTAL MENDATANG', '#1D4ED8'),
        h2('Tiga Fokus Prioritas Eksekusi Tim', { color: '#0F172A' }),
        cardRow([
          {
            bg: '#1D4ED8',
            radius: '16px',
            content: [
              svgCircleBadge('chart', '#F97316', '#FFFFFF'),
              p([txt('Monitoring Real-Time', { bold: true, color: '#FFFFFF', fontSize: '11pt' })], 'center'),
              p([txt('Dasbor kemajuan mingguan seragam untuk mempercepat deteksi bottleneck.', { color: '#DBEAFE', fontSize: '9.5pt' })], 'center'),
            ],
          },
          {
            bg: '#1D4ED8',
            radius: '16px',
            content: [
              svgCircleBadge('target', '#F97316', '#FFFFFF'),
              p([txt('Disiplin Anggaran', { bold: true, color: '#FFFFFF', fontSize: '11pt' })], 'center'),
              p([txt('Alokasi belanja difokuskan pada inisiatif berdampak langsung ke margin.', { color: '#DBEAFE', fontSize: '9.5pt' })], 'center'),
            ],
          },
          {
            bg: '#1D4ED8',
            radius: '16px',
            content: [
              svgCircleBadge('shield', '#F97316', '#FFFFFF'),
              p([txt('Kepatuhan SLA 98%', { bold: true, color: '#FFFFFF', fontSize: '11pt' })], 'center'),
              p([txt('Menaikkan standar ketepatan serah terima layanan internal dan mitra.', { color: '#DBEAFE', fontSize: '9.5pt' })], 'center'),
            ],
          },
        ]),
      ],
      [
        eyebrow('PETA JALAN EKSEKUSI', '#1D4ED8'),
        h2('Rencana Kerja 90 Hari Pertama', { color: '#0F172A' }),
        svgRoadmapTimeline({
          steps: [
            { phase: 'Bulan 01', title: 'Audit & Penyelarasan', detail: 'Kunci target KPI baru & PIC unit' },
            { phase: 'Bulan 02', title: 'Otomasi Alur Kerja', detail: 'Aktifkan dashboard mingguan' },
            { phase: 'Bulan 03', title: 'Evaluasi Dampak', detail: 'Tinjauan hasil kuartal pertama' },
          ],
          bg: '#F8FAFC',
          cardBg: '#FFFFFF',
          border: '#CBD5E1',
          ink: '#0F172A',
          muted: '#64748B',
          accent: '#1D4ED8',
        }),
        cardRow([
          {
            bg: '#EFF6FF',
            borderColor: '#1D4ED8',
            radius: '10px',
            content: [p([txt('PIC Koordinasi: operasional@perusahaan.co.id', { bold: true, color: '#1D4ED8', fontSize: '9.5pt' })], 'center')],
          },
          {
            bg: '#FFF7ED',
            borderColor: '#F97316',
            radius: '10px',
            content: [p([txt('Jadwal Kickoff: Senin Pekan Pertama Q1', { bold: true, color: '#C2410C', fontSize: '9.5pt' })], 'center')],
          },
        ]),
      ],
    ],
  },

  /* -------------------------------------------------------------------------
   * 3. PROYEK & SPRINT (Obsidian Engineering Blueprint · CAD & Velocity)
   * ----------------------------------------------------------------------- */
  {
    id: 'kerja-sprint',
    name: 'Proyek & Sprint',
    category: 'Kerja',
    tags: ['kerja', 'proyek', 'sprint', 'engineering', 'produk', 'roadmap', 'gelap'],
    pageColor: '#0F172A',
    accentColor: '#06B6D4',
    decorTheme: 'obsidian-grid',
    aspectRatio: '16:9',
    transition: 'slide',
    slides: [
      [
        cardRow([
          {
            bg: '#111C33',
            borderColor: '#1E293B',
            radius: '14px',
            content: [
              eyebrow('SIKLUS RILIS Q1 · TIM REKAYASA', '#10B981'),
              h1('Arsitektur Rilis & Stabilitas Sistem Inti', { color: '#F8FAFC', fontSize: '21pt' }),
              p([
                txt(
                  'Rekap kecepatan eksekusi Sprint 15, penurunan latensi layanan API, dan kesiapan peluncuran penuh.',
                  { color: '#94A3B8', fontSize: '10pt' }
                ),
              ]),
              p([txt('52 Story Points · 0 Regresi Kritis · 99,98% Uptime', { bold: true, color: '#06B6D4', fontSize: '9.5pt' })]),
            ],
          },
          {
            bg: '#0B1324',
            borderColor: '#1E293B',
            radius: '14px',
            content: [
              svgHeroGraphic({
                motif: 'cad',
                bg: '#0B1324',
                primary: '#06B6D4',
                accent: '#10B981',
                ink: '#F8FAFC',
                border: '#1E293B',
              }),
            ],
          },
        ]),
      ],
      [
        eyebrow('TELEMETRI KECEPATAN TIM', '#06B6D4'),
        h2('Konsistensi Velocity & Cakupan Pengujian', { color: '#F8FAFC' }),
        cardRow([
          {
            bg: '#111C33',
            borderColor: '#334155',
            radius: '12px',
            content: [
              svgBarChart({
                title: 'Story Points Terselesaikan',
                subtitle: 'Kapasitas target 45 poin per siklus',
                bars: [
                  { label: 'S-12', value: 40, display: '40' },
                  { label: 'S-13', value: 44, display: '44' },
                  { label: 'S-14', value: 47, display: '47' },
                  { label: 'S-15', value: 52, display: '52', highlight: true },
                ],
                bg: '#0F172A',
                border: '#334155',
                ink: '#F8FAFC',
                muted: '#94A3B8',
                primary: '#06B6D4',
                accent: '#10B981',
              }),
            ],
          },
          {
            bg: '#111C33',
            borderColor: '#334155',
            radius: '12px',
            content: [
              svgMetricRings({
                title: 'Indikator Kesehatan Sistem',
                items: [
                  { label: 'Uptime', sub: 'Produksi', pct: 99, display: '99,9%', color: '#10B981' },
                  { label: 'Coverage', sub: 'Uji Otomatis', pct: 94, display: '94%', color: '#06B6D4' },
                ],
                bg: '#0F172A',
                border: '#334155',
                ink: '#F8FAFC',
                muted: '#94A3B8',
                track: '#1E293B',
              }),
            ],
          },
        ]),
      ],
      [
        eyebrow('STATUS DELIVERABLES', '#06B6D4'),
        h2('Daftar Modul & Kesiapan Produksi', { color: '#F8FAFC' }),
        dataTable(
          ['Modul Fitur', 'Latensi p95', 'Status QA', 'Target Rilis'],
          [
            ['Autentikasi SSO & Token', '11 ms', 'Lulus Penuh', 'Rilis Hari Ini'],
            ['Sinkronisasi Real-Time', '14 ms', 'Lulus Beban 10K', 'Rilis Hari Ini'],
            ['Ekspor Dokumen Terjadwal', '38 ms', 'Uji Integrasi', 'Sprint 16'],
            ['Log Audit Keamanan', '9 ms', 'Lulus Penuh', 'Rilis Hari Ini'],
          ],
          { headerBg: '#0891B2', headerText: '#FFFFFF', cellText: '#E2E8F0' }
        ),
      ],
      [
        eyebrow('KAPABILITAS ARSITEKTUR', '#06B6D4'),
        h2('Pembaruan Infrastruktur Inti', { color: '#F8FAFC' }),
        cardRow([
          {
            bg: '#1E293B',
            borderColor: '#06B6D4',
            radius: '16px',
            content: [
              svgCircleBadge('rocket', '#10B981', '#0F172A'),
              p([txt('Deploy Tanpa Jeda', { bold: true, color: '#FFFFFF', fontSize: '11pt' })], 'center'),
              p([txt('Pembaruan layanan berjalan mulus tanpa memutus koneksi aktif.', { color: '#CBD5E1', fontSize: '9.5pt' })], 'center'),
            ],
          },
          {
            bg: '#1E293B',
            borderColor: '#06B6D4',
            radius: '16px',
            content: [
              svgCircleBadge('layers', '#06B6D4', '#0F172A'),
              p([txt('Replikasi Multi-Zona', { bold: true, color: '#FFFFFF', fontSize: '11pt' })], 'center'),
              p([txt('Failover otomatis antar region menjaga kesinambungan data tim.', { color: '#CBD5E1', fontSize: '9.5pt' })], 'center'),
            ],
          },
          {
            bg: '#1E293B',
            borderColor: '#10B981',
            radius: '16px',
            content: [
              svgCircleBadge('shield', '#10B981', '#0F172A'),
              p([txt('Enkripsi Menyeluruh', { bold: true, color: '#FFFFFF', fontSize: '11pt' })], 'center'),
              p([txt('Validasi sesi terenkripsi dengan audit akses terpusat.', { color: '#CBD5E1', fontSize: '9.5pt' })], 'center'),
            ],
          },
        ]),
      ],
      [
        eyebrow('JADWAL PELUNCURAN', '#06B6D4'),
        h2('Tahapan Rollout Bertahap ke Pengguna', { color: '#F8FAFC' }),
        svgRoadmapTimeline({
          steps: [
            { phase: 'Tahap 01', title: 'Canary 10%', detail: 'Monitor metrik 24 jam pertama' },
            { phase: 'Tahap 02', title: 'Ekspansi 50%', detail: 'Verifikasi beban memori & CPU' },
            { phase: 'Tahap 03', title: 'Rilis Penuh 100%', detail: 'Aktif di semua workspace' },
          ],
          bg: '#111C33',
          cardBg: '#1E293B',
          border: '#334155',
          ink: '#F8FAFC',
          muted: '#94A3B8',
          accent: '#06B6D4',
        }),
        pillBadge('Tim Siaga: engineering@aplikasi.id · Halaman Status: status.aplikasi.id', {
          shape: 'outline-pill',
          bgColor: '#111C33',
          borderColor: '#06B6D4',
          textColor: '#38BDF8',
          fontSize: '9.5pt',
        }),
      ],
    ],
  },

  /* -------------------------------------------------------------------------
   * 4. PROPOSAL PROYEK (Swiss Editorial Masthead · Royal + Teal)
   * ----------------------------------------------------------------------- */
  {
    id: 'kerja-proposal',
    name: 'Proposal Proyek',
    category: 'Kerja',
    tags: ['kerja', 'proposal', 'proyek', 'anggaran', 'klien', 'penawaran'],
    pageColor: '#FFFFFF',
    accentColor: '#1E40AF',
    decorTheme: 'swiss-minimal',
    aspectRatio: '16:9',
    transition: 'fade',
    slides: [
      [
        pillBadge('PENAWARAN RESMI IMPLEMENTASI · MITRA KORPORASI', {
          shape: 'outline-pill',
          bgColor: '#EFF6FF',
          borderColor: '#1E40AF',
          textColor: '#1E40AF',
          fontSize: '9.2pt',
          align: 'left',
        }),
        twoToneHeading('PROPOSAL', 'IMPLEMENTASI PROYEK', {
          topColor: '#1E40AF',
          bottomColor: '#0F172A',
          topSize: '21pt',
          bottomSize: '28pt',
        }),
        p([
          txt(
            'Rancangan solusi terpadu 12 minggu untuk menyederhanakan pelaporan lintas unit, mengurangi kesalahan input manual 80%, dan mempercepat keputusan manajemen.',
            { color: '#475569', fontSize: '10.5pt' }
          ),
        ]),
        cardRow([
          {
            bg: '#F8FAFC',
            borderColor: '#CBD5E1',
            radius: '10px',
            content: [
              p([txt('DURASI KERJA', { bold: true, color: '#1E40AF', fontSize: '8.5pt' })]),
              p([txt('12 Minggu Terjadwal', { bold: true, color: '#0F172A', fontSize: '10.5pt' })]),
            ],
          },
          {
            bg: '#F0FDFA',
            borderColor: '#99F6E4',
            radius: '10px',
            content: [
              p([txt('PROYEKSI ROI', { bold: true, color: '#0D9488', fontSize: '8.5pt' })]),
              p([txt('Balik Modal Bulan Ke-5', { bold: true, color: '#0F172A', fontSize: '10.5pt' })]),
            ],
          },
          {
            bg: '#F8FAFC',
            borderColor: '#CBD5E1',
            radius: '10px',
            content: [
              p([txt('DUKUNGAN', { bold: true, color: '#1E40AF', fontSize: '8.5pt' })]),
              p([txt('Garansi SLA 6 Bulan', { bold: true, color: '#0F172A', fontSize: '10.5pt' })]),
            ],
          },
        ]),
      ],
      [
        eyebrow('ESTIMASI DAMPAK & PENGEMBALIAN', '#1E40AF'),
        h2('Proyeksi Nilai Tambah 12 Bulan Pertama', { color: '#0F172A' }),
        cardRow([
          {
            bg: '#F8FAFC',
            borderColor: '#CBD5E1',
            radius: '12px',
            content: [
              p([txt('Tantangan Utama Saat Ini', { bold: true, color: '#1E40AF', fontSize: '11pt' })]),
              bullets([
                'Rekap laporan masih dikumpulkan manual lewat berkas terpisah.',
                'Waktu konsolidasi mingguan menyita hingga 14 jam kerja staf.',
                'Sulitnya melacak versi dokumen final sebelum disetujui direksi.',
              ]),
            ],
          },
          {
            bg: '#FFFFFF',
            borderColor: '#1E40AF',
            radius: '12px',
            content: [
              svgAreaTrend({
                title: 'Indeks Efisiensi Biaya Operasional',
                badge: 'BEP Bulan 5',
                points: [
                  { label: 'Bln 3', value: 26 },
                  { label: 'Bln 6', value: 58 },
                  { label: 'Bln 9', value: 86 },
                  { label: 'Bln 12', value: 118 },
                ],
                bg: '#FFFFFF',
                border: '#E2E8F0',
                ink: '#0F172A',
                muted: '#64748B',
                stroke: '#1E40AF',
                fillTint: 'rgba(30, 64, 175, 0.14)',
              }),
            ],
          },
        ]),
      ],
      [
        eyebrow('RINCIAN INVESTASI & TERMIN', '#1E40AF'),
        h2('Struktur Tahapan & Pembayaran Proyek', { color: '#0F172A' }),
        dataTable(
          ['Fase Proyek', 'Durasi', 'Keluaran Utama', 'Termin'],
          [
            ['Fase 1: Penemuan & Desain', 'Minggu 1–3', 'Dokumen Spesifikasi Final', '25%'],
            ['Fase 2: Pembangunan Modul', 'Minggu 4–8', 'Sistem Teruji di Staging', '40%'],
            ['Fase 3: Integrasi & Migrasi', 'Minggu 9–10', 'Uji Terima Pengguna (UAT)', '20%'],
            ['Fase 4: Pelatihan & Go-Live', 'Minggu 11–12', 'Operasional Penuh & Panduan', '15%'],
          ],
          { headerBg: '#1E40AF', headerText: '#FFFFFF' }
        ),
      ],
      [
        eyebrow('KEUNGGULAN LAYANAN', '#0D9488'),
        h2('Jaminan Kualitas & Transfer Pengetahuan', { color: '#0F172A' }),
        frameBox(
          '#0D9488',
          cardRow([
            {
              bg: '#1E40AF',
              radius: '14px',
              content: [
                p([txt('Arsitektur Modular', { bold: true, color: '#FFFFFF', fontSize: '11pt' })], 'center'),
                p([txt('Mudah dikembangkan di masa depan seiring pertumbuhan skala tim mitra.', { color: '#DBEAFE', fontSize: '9.5pt' })], 'center'),
              ],
            },
            {
              bg: '#1E40AF',
              radius: '14px',
              content: [
                p([txt('Integrasi API Penuh', { bold: true, color: '#FFFFFF', fontSize: '11pt' })], 'center'),
                p([txt('Terhubung aman ke sistem akuntansi serta direktori karyawan yang ada.', { color: '#DBEAFE', fontSize: '9.5pt' })], 'center'),
              ],
            },
            {
              bg: '#1E40AF',
              radius: '14px',
              content: [
                p([txt('Pelatihan Lengkap', { bold: true, color: '#FFFFFF', fontSize: '11pt' })], 'center'),
                p([txt('Lokakarya admin & staf ditambah buku panduan operasional berbahasa Indonesia.', { color: '#DBEAFE', fontSize: '9.5pt' })], 'center'),
              ],
            },
          ])
        ),
      ],
      [
        eyebrow('LANGKAH BERIKUTNYA', '#1E40AF'),
        h2('Jadwal Persetujuan & Rapat Kickoff', { color: '#0F172A' }),
        svgRoadmapTimeline({
          steps: [
            { phase: 'Minggu 01', title: 'Persetujuan Lingkup', detail: 'Tanda tangan kontrak & PIC' },
            { phase: 'Minggu 02', title: 'Rapat Kickoff', detail: 'Penyerahan akses & jadwal' },
            { phase: 'Minggu 06', title: 'Demo Tengah Jalan', detail: 'Evaluasi purwarupa modul inti' },
          ],
          bg: '#F8FAFC',
          cardBg: '#FFFFFF',
          border: '#CBD5E1',
          ink: '#0F172A',
          muted: '#64748B',
          accent: '#1E40AF',
        }),
        pillBadge('Hubungi Tim Kemitraan: proposal@mitrasolusi.co.id · www.mitrasolusi.co.id', {
          shape: 'pill',
          bgColor: '#1E40AF',
          textColor: '#FFFFFF',
          fontSize: '10pt',
        }),
      ],
    ],
  },

  /* -------------------------------------------------------------------------
   * 5. MATERI KULIAH (Warm Editorial Terracotta + Teal Arch · Quadrant + Silabus)
   * ----------------------------------------------------------------------- */
  {
    id: 'pendidikan-kuliah',
    name: 'Materi Kuliah',
    category: 'Pendidikan',
    tags: ['pendidikan', 'kuliah', 'silabus', 'mahasiswa', 'dosen', 'bahan ajar'],
    pageColor: '#FFFDF9',
    accentColor: '#B45309',
    decorTheme: 'editorial-arch',
    aspectRatio: '16:9',
    transition: 'fade',
    slides: [
      [
        cardRow([
          {
            bg: '#7C2D12',
            radius: '16px',
            content: [
              eyebrow('BAHAN AJAR PERKULIAHAN · PERTEMUAN 04', '#FED7AA'),
              h1('Pengantar Sistem & Kajian Teori Komparatif', { color: '#FFFBF5', fontSize: '21pt' }),
              p([
                txt(
                  'Membahas evolusi paradigma struktural, perbandingan pendekatan adaptif modern, serta analisis studi kasus terapan.',
                  { color: '#FFEDD5', fontSize: '10pt' }
                ),
              ]),
              p([txt('Dr. Rina Kusuma, M.Si. · Semester Genap 2026', { bold: true, color: '#FFFFFF', fontSize: '9.5pt' })]),
            ],
          },
          {
            bg: '#FFFDF9',
            borderColor: '#E5DACB',
            radius: '16px',
            content: [
              svgHeroGraphic({
                motif: 'arch',
                bg: '#FFFDF9',
                primary: '#B45309',
                accent: '#0F766E',
                ink: '#1C1917',
                border: '#E5DACB',
              }),
            ],
          },
        ]),
      ],
      [
        eyebrow('PETA KONSEP MATERI', '#B45309'),
        h2('Perbandingan Kerangka Klasik vs Modern', { color: '#1C1917' }),
        cardRow([
          {
            bg: '#FFFFFF',
            borderColor: '#E5DACB',
            radius: '12px',
            content: [
              p([txt('Pokok Bahasan Inti', { bold: true, color: '#B45309', fontSize: '11pt' })]),
              bullets([
                'Mengapa struktur hierarkis kaku gagal merespons perubahan cepat.',
                'Mengukur trade-off biaya koordinasi versus keandalan keluaran.',
                'Kriteria memilih pendekatan terpadu untuk studi lapangan.',
              ]),
            ],
          },
          {
            bg: '#FAF5EE',
            borderColor: '#E5DACB',
            radius: '12px',
            content: [
              svgMatrixQuad({
                title: 'Kuadran Klasifikasi Pendekatan',
                quads: [
                  { tag: 'Kuadran I', label: 'Struktur Klasik' },
                  { tag: 'Fokus Utama', label: 'Adaptif Terpadu', active: true },
                  { tag: 'Kuadran III', label: 'Ad-Hoc Lokal' },
                  { tag: 'Kuadran IV', label: 'Hibrida Transisi' },
                ],
                bg: '#FFFFFF',
                cardBg: '#FFFDF9',
                border: '#E5DACB',
                ink: '#1C1917',
                muted: '#78716C',
                accent: '#B45309',
                accentSoft: '#FFF7ED',
              }),
            ],
          },
        ]),
      ],
      [
        eyebrow('SILABUS & RUBRIK', '#B45309'),
        h2('Jadwal Materi & Bobot Penilaian Semester', { color: '#1C1917' }),
        dataTable(
          ['Pekan', 'Pokok Bahasan', 'Referensi Utama', 'Bobot'],
          [
            ['Minggu 1–4', 'Fondasi Teori & Konsep Dasar', 'Bab 1–3 Buku Ajar', '20%'],
            ['Minggu 5–8', 'Analisis Kasus Komparatif', '2 Artikel Jurnal Terindeks', '30%'],
            ['Minggu 9–12', 'Desain Proyek Penelitian Mini', 'Panduan Riset Lapangan', '30%'],
            ['Minggu 13–14', 'Seminar Hasil & Ujian Akhir', 'Presentasi & Review', '20%'],
          ],
          { headerBg: '#B45309', headerText: '#FFFFFF' }
        ),
      ],
      [
        eyebrow('AKTIVITAS BELAJAR', '#B45309'),
        h2('Tiga Metode Partisipasi Mahasiswa', { color: '#1C1917' }),
        cardRow([
          {
            bg: '#B45309',
            radius: '16px',
            content: [
              svgCircleBadge('book', '#0F766E', '#FFFFFF'),
              p([txt('Pra-Baca Terarah', { bold: true, color: '#FFFFFF', fontSize: '11pt' })], 'center'),
              p([txt('Menelaah dua jurnal acuan dan menulis tiga pertanyaan kritis sebelum kelas.', { color: '#FFEDD5', fontSize: '9.5pt' })], 'center'),
            ],
          },
          {
            bg: '#B45309',
            radius: '16px',
            content: [
              svgCircleBadge('compass', '#0F766E', '#FFFFFF'),
              p([txt('Bedah Kasus Tim', { bold: true, color: '#FFFFFF', fontSize: '11pt' })], 'center'),
              p([txt('Kelompok kecil merumuskan rekomendasi penyelesaian masalah terstruktur.', { color: '#FFEDD5', fontSize: '9.5pt' })], 'center'),
            ],
          },
          {
            bg: '#B45309',
            radius: '16px',
            content: [
              svgCircleBadge('brain', '#0F766E', '#FFFFFF'),
              p([txt('Esai Refleksi 500 Kata', { bold: true, color: '#FFFFFF', fontSize: '11pt' })], 'center'),
              p([txt('Sintesis mandiri menghubungkan teori pertemuan dengan isu terkini.', { color: '#FFEDD5', fontSize: '9.5pt' })], 'center'),
            ],
          },
        ]),
      ],
      [
        eyebrow('PANDUAN PENUGASAN MINGGU INI', '#0F766E'),
        h2('Ketentuan Tugas & Pemantik Diskusi', { color: '#1C1917' }),
        cardRow([
          {
            bg: '#FFFFFF',
            borderColor: '#B45309',
            radius: '14px',
            content: [
              p([txt('TUGAS INDIVIDU & TENGGAT', { bold: true, color: '#B45309', fontSize: '9.5pt' })]),
              bullets([
                'Bandingkan dua studi kasus pertemuan ini maksimal 500 kata.',
                'Unggah format PDF ke portal kelas paling lambat Jumat 17.00 WIB.',
                'Sertakan minimal 2 kutipan sumber jurnal resmi 5 tahun terakhir.',
              ]),
            ],
          },
          {
            bg: '#7C2D12',
            radius: '14px',
            content: [
              p([txt('KONTAK & MATERI DOSEN', { bold: true, color: '#FED7AA', fontSize: '9.5pt' })]),
              p([txt('Seluruh slide kuliah dan daftar bacaan tersedia di e-learning.', { color: '#FFFFFF', fontSize: '10.5pt' })]),
              p([txt('Email: kuliah.sistem@kampus.ac.id', { bold: true, color: '#FFFFFF', fontSize: '10pt' })]),
            ],
          },
        ]),
      ],
    ],
  },

  /* -------------------------------------------------------------------------
   * 6. SKRIPSI & RISET (Emerald Scholar · Thesis Defense Charts & Hypothesis Matrix)
   * ----------------------------------------------------------------------- */
  {
    id: 'pendidikan-skripsi',
    name: 'Skripsi & Riset',
    category: 'Pendidikan',
    tags: ['pendidikan', 'skripsi', 'tesis', 'sidang', 'penelitian', 'hijau'],
    pageColor: '#FFFFFF',
    accentColor: '#047857',
    decorTheme: 'emerald-scholar',
    aspectRatio: '16:9',
    transition: 'slide',
    slides: [
      [
        pillBadge('SIDANG HASIL PENELITIAN · PROGRAM SARJANA', {
          shape: 'outline-pill',
          bgColor: '#ECFDF5',
          borderColor: '#047857',
          textColor: '#064E3B',
          fontSize: '9.5pt',
        }),
        twoToneHeading('SEMINAR HASIL', 'SKRIPSI & RISET', {
          topColor: '#047857',
          bottomColor: '#0F172A',
          topSize: '21pt',
          bottomSize: '30pt',
          align: 'center',
        }),
        p([
          txt(
            'Pengaruh Tata Kelola Digital & Kesiapan Tim Terhadap Efektivitas Keputusan Operasional',
            { bold: true, color: '#334155', fontSize: '11pt' }
          ),
        ], 'center'),
        cardRow([
          {
            bg: '#ECFDF5',
            borderColor: '#047857',
            radius: '12px',
            content: [
              p([txt('SAMPEL VALID', { bold: true, color: '#047857', fontSize: '8.5pt' })], 'center'),
              p([txt('n = 240 Responden', { bold: true, color: '#0F172A', fontSize: '10.5pt' })], 'center'),
            ],
          },
          {
            bg: '#FFFBEB',
            borderColor: '#D97706',
            radius: '12px',
            content: [
              p([txt('RELIABILITAS', { bold: true, color: '#B45309', fontSize: '8.5pt' })], 'center'),
              p([txt('Cronbach Alpha 0,89', { bold: true, color: '#0F172A', fontSize: '10.5pt' })], 'center'),
            ],
          },
          {
            bg: '#ECFDF5',
            borderColor: '#047857',
            radius: '12px',
            content: [
              p([txt('SIGNIFIKANSI', { bold: true, color: '#047857', fontSize: '8.5pt' })], 'center'),
              p([txt('R² = 74,2% (p < 0,001)', { bold: true, color: '#0F172A', fontSize: '10.5pt' })], 'center'),
            ],
          },
        ]),
      ],
      [
        eyebrow('BAB III · INSTRUMEN & VALIDITAS DATA', '#047857'),
        h2('Kualitas Pengukuran & Sebaran Sampel', { color: '#0F172A' }),
        cardRow([
          {
            bg: '#F8FAFC',
            borderColor: '#D1FAE5',
            radius: '12px',
            content: [
              p([txt('Metodologi Pengumpulan Data', { bold: true, color: '#047857', fontSize: '11pt' })]),
              bullets([
                'Teknik stratified random sampling pada 12 unit kerja.',
                'Skala Likert 5 tingkat telah melalui uji validitas konvergen.',
                'Seluruh asumsi klasik normalitas dan autokorelasi terpenuhi.',
              ]),
            ],
          },
          {
            bg: '#FFFFFF',
            borderColor: '#047857',
            radius: '12px',
            content: [
              svgMetricRings({
                title: 'Kualitas Instrumen & Model (%)',
                items: [
                  { label: 'Respons', sub: '240 Terkumpul', pct: 95, display: '95%', color: '#047857' },
                  { label: 'Reliabel', sub: 'Alpha 0,89', pct: 89, display: '89%', color: '#D97706' },
                  { label: 'R-Square', sub: 'Daya Jelajah', pct: 74, display: '74%', color: '#0D9488' },
                ],
                bg: '#FFFFFF',
                border: '#D1FAE5',
                ink: '#0F172A',
                muted: '#64748B',
                track: '#ECFDF5',
              }),
            ],
          },
        ]),
      ],
      [
        eyebrow('BAB IV · HASIL ANALISIS STATISTIK', '#047857'),
        h2('Distribusi Skor & Perbandingan Kelompok Uji', { color: '#0F172A' }),
        cardRow([
          {
            bg: '#FFFFFF',
            borderColor: '#D1FAE5',
            radius: '12px',
            content: [
              svgBarChart({
                title: 'Rata-Rata Skor Variabel (Skala 1–5)',
                subtitle: 'Kelompok perlakuan meningkat konsisten',
                bars: [
                  { label: 'Kontrol', value: 3.1, display: '3,10' },
                  { label: 'Baseline', value: 3.5, display: '3,52' },
                  { label: 'Tahap 1', value: 4.1, display: '4,14' },
                  { label: 'Tahap 2', value: 4.6, display: '4,62', highlight: true },
                ],
                bg: '#F8FAFC',
                border: '#D1FAE5',
                ink: '#0F172A',
                muted: '#64748B',
                primary: '#10B981',
                accent: '#047857',
              }),
            ],
          },
          {
            bg: '#064E3B',
            radius: '12px',
            content: [
              p([txt('Interpretasi Kunci', { bold: true, color: '#6EE7B7', fontSize: '11pt' })]),
              bullets(
                [
                  'Kenaikan skor +1,52 poin pada kelompok perlakuan dibanding kontrol.',
                  'Nilai VIF < 2,1 menegaskan bebas multikolinearitas.',
                  'Temuan mendukung teori adopsi teknologi terkini.',
                ],
                '#ECFDF5',
                '9.8pt'
              ),
            ],
          },
        ]),
      ],
      [
        eyebrow('PENGUJIAN HIPOTESIS', '#047857'),
        h2('Matriks Keputusan Uji Empiris', { color: '#0F172A' }),
        dataTable(
          ['Jalur Hipotesis', 'Koefisien (β)', 't-Statistik', 'p-Value', 'Keputusan'],
          [
            ['H1: Tata Kelola -> Kualitas', '+0,48', '5,42', '< 0,001', 'Diterima'],
            ['H2: Kesiapan -> Efektivitas', '+0,36', '4,18', '< 0,001', 'Diterima'],
            ['H3: Mediasi Terintegrasi', '+0,29', '3,65', '0,002', 'Diterima'],
            ['H4: Moderasi Pengalaman', '+0,14', '1,82', '0,071', 'Tidak Signifikan'],
          ],
          { headerBg: '#047857', headerText: '#FFFFFF' }
        ),
        pillBadge('Tiga dari empat hipotesis utama terkonfirmasi signifikan pada taraf α = 0,05', {
          shape: 'outline-pill',
          bgColor: '#ECFDF5',
          borderColor: '#047857',
          textColor: '#047857',
          fontSize: '9.5pt',
        }),
      ],
      [
        eyebrow('BAB V · PENUTUP', '#047857'),
        h2('Simpulan, Kontribusi & Terima Kasih Penguji', { color: '#0F172A' }),
        frameBox(
          '#D97706',
          cardRow([
            {
              bg: '#047857',
              radius: '14px',
              content: [
                p([txt('Kontribusi Teoretis', { bold: true, color: '#FFFFFF', fontSize: '11pt' })], 'center'),
                p([txt('Memvalidasi peran mediasi kesiapan tim pada konteks organisasi lokal.', { color: '#ECFDF5', fontSize: '9.5pt' })], 'center'),
              ],
            },
            {
              bg: '#047857',
              radius: '14px',
              content: [
                p([txt('Implikasi Praktis', { bold: true, color: '#FFFFFF', fontSize: '11pt' })], 'center'),
                p([txt('Rekomendasi pelatihan digital bertahap sebelum peluncuran sistem.', { color: '#ECFDF5', fontSize: '9.5pt' })], 'center'),
              ],
            },
            {
              bg: '#047857',
              radius: '14px',
              content: [
                p([txt('Saran Riset Lanjut', { bold: true, color: '#FFFFFF', fontSize: '11pt' })], 'center'),
                p([txt('Studi longitudinal 12 bulan untuk menguji konsistensi dampak.', { color: '#ECFDF5', fontSize: '9.5pt' })], 'center'),
              ],
            },
          ])
        ),
        p([txt('Terima kasih Dewan Penguji · Naskah & kode uji tersedia: peneliti@universitas.ac.id', { bold: true, color: '#047857', fontSize: '9.5pt' })], 'center'),
      ],
    ],
  },

  /* -------------------------------------------------------------------------
   * 7. PELATIHAN (Botanical Pine & Gold · Interactive Workshop Flow)
   * ----------------------------------------------------------------------- */
  {
    id: 'pendidikan-pelatihan',
    name: 'Pelatihan',
    category: 'Pendidikan',
    tags: ['pendidikan', 'pelatihan', 'workshop', 'training', 'kompetensi'],
    pageColor: '#F9FCF9',
    accentColor: '#15803D',
    decorTheme: 'botanical-sage',
    aspectRatio: '16:9',
    transition: 'fade',
    slides: [
      [
        cardRow([
          {
            bg: '#14532D',
            radius: '16px',
            content: [
              eyebrow('LOKAKARYA TERAPAN · 1 HARI INTENSIF', '#FDE047'),
              h1('Simulasi Kasus Nyata & Penguasaan Keterampilan', { color: '#FFFFFF', fontSize: '21pt' }),
              p([
                txt(
                  'Kurikulum berbasis praktik langsung (75% simulasi, 25% teori inti) sehingga tim siap menerapkan materi hari ini juga.',
                  { color: '#DCFCE7', fontSize: '10pt' }
                ),
              ]),
              p([txt('Tim Fasilitator Kompetensi · Angkatan XI 2026', { bold: true, color: '#FFFFFF', fontSize: '9.5pt' })]),
            ],
          },
          {
            bg: '#FFFFFF',
            borderColor: '#CFE3CF',
            radius: '16px',
            content: [
              svgHeroGraphic({
                motif: 'modular',
                bg: '#FFFFFF',
                primary: '#15803D',
                accent: '#EAB308',
                ink: '#0F172A',
                border: '#CFE3CF',
              }),
            ],
          },
        ]),
      ],
      [
        eyebrow('ALUR PENGUASAAN MATERI', '#15803D'),
        h2('Tiga Tahap Metode Pembelajaran Aktif', { color: '#0F172A' }),
        svgRoadmapTimeline({
          steps: [
            { phase: 'Sesi 01 (25%)', title: 'Kerangka Dasar', detail: 'Pemahaman prinsip & alat kerja' },
            { phase: 'Sesi 02 (50%)', title: 'Simulasi Praktik', detail: 'Bedah kasus riil dalam tim kecil' },
            { phase: 'Sesi 03 (25%)', title: 'Coaching Ahli', detail: 'Evaluasi proyek mandiri peserta' },
          ],
          bg: '#FFFFFF',
          cardBg: '#F4F7F4',
          border: '#CFE3CF',
          ink: '#0F172A',
          muted: '#475569',
          accent: '#15803D',
        }),
        cardRow([
          {
            bg: '#FFFFFF',
            borderColor: '#CFE3CF',
            radius: '10px',
            content: [p([txt('Pendekatan 100% Partisipatif — Setiap peserta menyelesaikan 1 proyek kerja mini.', { bold: true, color: '#15803D', fontSize: '9.8pt' })], 'center')],
          },
        ]),
      ],
      [
        eyebrow('SUSUNAN ACARA', '#15803D'),
        h2('Jadwal Lengkap & Hasil Setiap Sesi', { color: '#0F172A' }),
        dataTable(
          ['Waktu', 'Aktivitas Utama', 'Metode', 'Hasil Peserta'],
          [
            ['09.00 – 10.30', 'Pemetaan Akar Masalah', 'Diskusi Terarah', 'Daftar Prioritas Tim'],
            ['10.45 – 12.15', 'Lokakarya & Studi Kasus', 'Simulasi Kelompok', 'Purwarupa Solusi'],
            ['13.30 – 14.45', 'Presentasi & Review Mentor', 'Umpan Balik Langsung', 'Rencana Aksi'],
            ['15.00 – 15.30', 'Komitmen Implementasi', 'Checklist 30 Hari', 'Sertifikat & Modul'],
          ],
          { headerBg: '#15803D', headerText: '#FFFFFF' }
        ),
      ],
      [
        eyebrow('TOOLKIT PESERTA', '#15803D'),
        h2('Perangkat Kerja yang Dibawa Pulang', { color: '#0F172A' }),
        cardRow([
          {
            bg: '#FFFFFF',
            borderColor: '#15803D',
            radius: '16px',
            content: [
              p([txt('Templat Baku Siap Pakai', { bold: true, color: '#15803D', fontSize: '11pt' })], 'center'),
              bullets([
                'Format laporan mingguan & lembar evaluasi kerja.',
                'Checklist kendali mutu siap duplikasi tim.',
              ]),
            ],
          },
          {
            bg: '#FFFFFF',
            borderColor: '#15803D',
            radius: '16px',
            content: [
              p([txt('Bank Skenario Kasus', { bold: true, color: '#15803D', fontSize: '11pt' })], 'center'),
              bullets([
                '10 studi kasus lapangan beserta kunci pembahasan.',
                'Panduan fasilitasi rapat pemecahan masalah.',
              ]),
            ],
          },
          {
            bg: '#FFFFFF',
            borderColor: '#15803D',
            radius: '16px',
            content: [
              p([txt('Sesi Pendampingan', { bold: true, color: '#15803D', fontSize: '11pt' })], 'center'),
              bullets([
                'Sesi tanya jawab lanjutan 14 hari pasca kelas.',
                'Akses forum alumni & pembaruan materi tahunan.',
              ]),
            ],
          },
        ]),
      ],
      [
        eyebrow('TINDAK LANJUT 30 HARI', '#15803D'),
        h2('Checklist Implementasi & Akses Materi', { color: '#0F172A' }),
        cardRow([
          {
            bg: '#FFFFFF',
            borderColor: '#CFE3CF',
            radius: '14px',
            content: [
              p([txt('Komitmen Pekan Pertama', { bold: true, color: '#15803D', fontSize: '11pt' })]),
              bullets([
                'Pilih satu proses kerja yang paling lambat di unit Anda.',
                'Uji coba templat baru bersama minimal 3 rekan tim.',
                'Catat waktu hematnya untuk dibahas pada evaluasi hari ke-14.',
              ]),
            ],
          },
          {
            bg: '#14532D',
            radius: '14px',
            content: [
              p([txt('PORTAL REPOSITORI PESERTA', { bold: true, color: '#FDE047', fontSize: '9.5pt' })]),
              p([txt('Unduh seluruh buku kerja, contoh kasus, dan sertifikat melalui portal resmi kami.', { color: '#FFFFFF', fontSize: '10pt' })]),
              p([txt('academy.cakrawala.id · pelatihan@cakrawala.id', { bold: true, color: '#DCFCE7', fontSize: '9.5pt' })]),
            ],
          },
        ]),
      ],
    ],
  },

  /* -------------------------------------------------------------------------
   * 8. BISNIS & STARTUP (Dark Charcoal + Gold Pitch Deck · Traction & Use of Funds)
   * ----------------------------------------------------------------------- */
  {
    id: 'bisnis-pitch',
    name: 'Bisnis & Startup',
    category: 'Bisnis',
    tags: ['bisnis', 'startup', 'pitch', 'investor', 'pendanaan', 'emas'],
    pageColor: '#0F172A',
    accentColor: '#F59E0B',
    decorTheme: 'amber-boardroom',
    aspectRatio: '16:9',
    transition: 'slide',
    slides: [
      [
        cardRow([
          {
            bg: '#1E293B',
            borderColor: '#F59E0B',
            radius: '14px',
            content: [
              eyebrow('INVESTOR PITCH DECK · SERI PERTUMBUHAN', '#F59E0B'),
              h1('Skala Pasar, Traksi Produk & Strategi Ekspansi', { color: '#F8FAFC', fontSize: '21pt' }),
              p([
                txt(
                  'Infrastruktur kerja kolaboratif untuk tim korporasi dengan pertumbuhan ARR 3,2x dan retensi pelanggan 128%.',
                  { color: '#CBD5E1', fontSize: '10pt' }
                ),
              ]),
              p([txt('Jakarta · Tahun Operasional 2026', { bold: true, color: '#F59E0B', fontSize: '9.5pt' })]),
            ],
          },
          {
            bg: '#0B1324',
            borderColor: '#334155',
            radius: '14px',
            content: [
              svgAreaTrend({
                title: 'Pertumbuhan ARR Tahunan',
                badge: '3,2x YoY',
                points: [
                  { label: 'Q1', value: 18 },
                  { label: 'Q2', value: 31 },
                  { label: 'Q3', value: 49 },
                  { label: 'Q4', value: 72 },
                ],
                bg: '#0B1324',
                border: '#334155',
                ink: '#F8FAFC',
                muted: '#94A3B8',
                stroke: '#F59E0B',
                fillTint: 'rgba(245, 158, 11, 0.16)',
              }),
            ],
          },
        ]),
      ],
      [
        eyebrow('UNIT ECONOMICS & TRAKSI', '#F59E0B'),
        h2('Kesehatan Pendapatan Berulang & Retensi', { color: '#F8FAFC' }),
        cardRow([
          {
            bg: '#1E293B',
            borderColor: '#334155',
            radius: '12px',
            content: [
              svgBarChart({
                title: 'Pendapatan Berulang (Miliar Rp)',
                subtitle: 'Ekspansi organik lintas sektor',
                bars: [
                  { label: 'Q1', value: 2.4, display: '2,4M' },
                  { label: 'Q2', value: 3.8, display: '3,8M' },
                  { label: 'Q3', value: 5.5, display: '5,5M' },
                  { label: 'Q4', value: 7.8, display: '7,8M', highlight: true },
                ],
                bg: '#0F172A',
                border: '#334155',
                ink: '#F8FAFC',
                muted: '#94A3B8',
                primary: '#64748B',
                accent: '#F59E0B',
              }),
            ],
          },
          {
            bg: '#1E293B',
            borderColor: '#F59E0B',
            radius: '12px',
            content: [
              p([txt('Metrik Unit Economics', { bold: true, color: '#F59E0B', fontSize: '11pt' })]),
              bullets(
                [
                  'Net Dollar Retention (NDR): 128% YoY.',
                  'Rasio LTV / CAC: 4,6x dalam 18 bulan.',
                  'Gross Margin Software: 81% stabil.',
                  'Payback Period Akuisisi: 5,2 bulan.',
                ],
                '#F8FAFC',
                '9.8pt'
              ),
            ],
          },
        ]),
      ],
      [
        eyebrow('POSISI KOMPETITIF', '#F59E0B'),
        h2('Keunggulan Produk di Segmen Enterprise', { color: '#F8FAFC' }),
        dataTable(
          ['Kapabilitas', 'Platform Kami', 'Solusi Lama', 'Dampak Klien'],
          [
            ['Waktu Onboarding', '< 48 Jam', '4–8 Minggu', 'Adopsi 5x Lebih Cepat'],
            ['Keamanan & Audit', 'Audit Log & SSO Bawaan', 'Plugin Terpisah', 'Kepatuhan Instan'],
            ['Total Biaya Lisensi', 'Transparan Per Kursi', 'Biaya Tersembunyi', 'Hemat hingga 35%'],
            ['Integrasi ERP', 'Konektor Siap Pakai', 'Integrasi Kustom Lama', 'Zero Dev Delay'],
          ],
          { headerBg: '#D97706', headerText: '#0F172A', cellText: '#E2E8F0' }
        ),
      ],
      [
        eyebrow('MODEL BISNIS & SKALA', '#F59E0B'),
        h2('Tiga Mesin Pertumbuhan Jangka Panjang', { color: '#F8FAFC' }),
        cardRow([
          {
            bg: '#1E293B',
            borderColor: '#F59E0B',
            radius: '16px',
            content: [
              svgCircleBadge('rocket', '#F59E0B', '#0F172A'),
              p([txt('Land & Expand', { bold: true, color: '#FFFFFF', fontSize: '11pt' })], 'center'),
              p([txt('Masuk melalui satu departemen lalu meluas ke seluruh grup usaha.', { color: '#CBD5E1', fontSize: '9.5pt' })], 'center'),
            ],
          },
          {
            bg: '#1E293B',
            borderColor: '#38BDF8',
            radius: '16px',
            content: [
              svgCircleBadge('chart', '#38BDF8', '#0F172A'),
              p([txt('Langganan Tahunan', { bold: true, color: '#FFFFFF', fontSize: '11pt' })], 'center'),
              p([txt('84% kontrak berdurasi tahunan menjaga prediktabilitas arus kas.', { color: '#CBD5E1', fontSize: '9.5pt' })], 'center'),
            ],
          },
          {
            bg: '#1E293B',
            borderColor: '#F59E0B',
            radius: '16px',
            content: [
              svgCircleBadge('shield', '#F59E0B', '#0F172A'),
              p([txt('Moat Regulasi', { bold: true, color: '#FFFFFF', fontSize: '11pt' })], 'center'),
              p([txt('Standar kepatuhan lokal sulit ditiru vendor luar negeri dalam singkat.', { color: '#CBD5E1', fontSize: '9.5pt' })], 'center'),
            ],
          },
        ]),
      ],
      [
        eyebrow('ALOKASI PENDANAAN', '#F59E0B'),
        h2('Peta Jalan Ekspansi 18 Bulan', { color: '#F8FAFC' }),
        svgRoadmapTimeline({
          steps: [
            { phase: '45% Produk', title: 'Otomasi & AI Inti', detail: 'Perluasan konektor ERP enterprise' },
            { phase: '35% GTM', title: 'Ekspansi Regional', detail: 'Tim akun strategis 5 kota utama' },
            { phase: '20% Ops', title: 'Sertifikasi & SLA', detail: 'Infrastruktur ketersediaan tinggi' },
          ],
          bg: '#0B1324',
          cardBg: '#1E293B',
          border: '#334155',
          ink: '#F8FAFC',
          muted: '#94A3B8',
          accent: '#F59E0B',
        }),
        pillBadge('Kontak Pendiri: founders@venture-cakrawala.id · www.venture-cakrawala.id', {
          shape: 'outline-pill',
          bgColor: '#1E293B',
          borderColor: '#F59E0B',
          textColor: '#FDE68A',
          fontSize: '9.5pt',
        }),
      ],
    ],
  },

  /* -------------------------------------------------------------------------
   * 9. LAPORAN DIREKSI (Ivory & Midnight Slate Boardroom · Keuangan + Resolusi)
   * ----------------------------------------------------------------------- */
  {
    id: 'bisnis-direksi',
    name: 'Laporan Direksi',
    category: 'Bisnis',
    tags: ['bisnis', 'direksi', 'board', 'keuangan', 'korporasi'],
    pageColor: '#FFFDF7',
    accentColor: '#B45309',
    decorTheme: 'editorial-arch',
    aspectRatio: '16:9',
    transition: 'fade',
    slides: [
      [
        cardRow([
          {
            bg: '#FFFFFF',
            borderColor: '#E5DACB',
            radius: '14px',
            content: [
              eyebrow('RAPAT DIREKSI & DEWAN KOMISARIS', '#B45309'),
              h1('Ringkasan Keuangan & Tata Kelola Korporasi', { color: '#1E293B', fontSize: '21pt' }),
              p([
                txt(
                  'Pertanggungjawaban kinerja keuangan tahun buku 2026, profitabilitas segmen usaha, serta keputusan strategis.',
                  { color: '#475569', fontSize: '10pt' }
                ),
              ]),
              p([txt('Dokumen Terbatas · Direksi Utama & Keuangan', { bold: true, color: '#B45309', fontSize: '9.5pt' })]),
            ],
          },
          {
            bg: '#1E293B',
            radius: '14px',
            content: [
              eyebrow('SOROTAN KONSOLIDASI', '#FBBF24'),
              h2('Rp 148,5 Miliar', { color: '#FFFFFF', fontSize: '22pt' }),
              p([txt('Pendapatan Konsolidasi (+16,4% vs Target RKA)', { color: '#E2E8F0', fontSize: '10pt' })]),
              bullets(
                [
                  'Margin EBITDA terjaga kuat pada level 24,5%',
                  'Arus kas bebas positif di seluruh lini usaha',
                  'Rasio likuiditas aman di angka 2,1x kewajiban lancar',
                ],
                '#CBD5E1',
                '9.5pt'
              ),
            ],
          },
        ]),
      ],
      [
        eyebrow('KINERJA SEGMEN & MARGIN', '#B45309'),
        h2('Kontribusi Lini Usaha & Rasio Kas', { color: '#1E293B' }),
        cardRow([
          {
            bg: '#FFFFFF',
            borderColor: '#E5DACB',
            radius: '12px',
            content: [
              svgBarChart({
                title: 'Pendapatan per Segmen (Miliar Rp)',
                subtitle: 'Segmen B2B Enterprise menjadi motor utama',
                bars: [
                  { label: 'Ritel', value: 34, display: '34M' },
                  { label: 'B2B', value: 64.5, display: '64,5M', highlight: true },
                  { label: 'Layanan', value: 32, display: '32M' },
                  { label: 'Mitra', value: 18, display: '18M' },
                ],
                bg: '#FFFDF7',
                border: '#E5DACB',
                ink: '#1E293B',
                muted: '#64748B',
                primary: '#64748B',
                accent: '#B45309',
              }),
            ],
          },
          {
            bg: '#FFFFFF',
            borderColor: '#E5DACB',
            radius: '12px',
            content: [
              svgMetricRings({
                title: 'Rasio Kunci Keuangan (%)',
                items: [
                  { label: 'EBITDA', sub: 'Target 22%', pct: 82, display: '24,5%', color: '#B45309' },
                  { label: 'Capex', sub: 'Serapan Efektif', pct: 91, display: '91%', color: '#1E293B' },
                ],
                bg: '#FFFDF7',
                border: '#E5DACB',
                ink: '#1E293B',
                muted: '#64748B',
                track: '#EDE5D8',
              }),
            ],
          },
        ]),
      ],
      [
        eyebrow('LAPORAN REALISASI ANGGARAN', '#B45309'),
        h2('Perbandingan Realisasi Terhadap RKA', { color: '#1E293B' }),
        dataTable(
          ['Segmen Bisnis', 'Realisasi', 'Target RKA', 'Varian', 'Catatan'],
          [
            ['Solusi Enterprise (B2B)', 'Rp 64,5 M', 'Rp 58,0 M', '+11,2%', 'Kontrak korporat baru'],
            ['Layanan Terkelola', 'Rp 32,0 M', 'Rp 30,5 M', '+4,9%', 'Perpanjangan 96%'],
            ['Operasional Ritel', 'Rp 34,0 M', 'Rp 35,0 M', '-2,8%', 'Konsolidasi gerai'],
            ['Saluran Kemitraan', 'Rp 18,0 M', 'Rp 16,5 M', '+9,1%', 'Ekspansi daerah'],
          ],
          { headerBg: '#1E293B', headerText: '#FFFFFF' }
        ),
      ],
      [
        eyebrow('AGENDA KEPUTUSAN DIREKSI', '#B45309'),
        h2('Tiga Resolusi Prioritas Kuartal Berikutnya', { color: '#1E293B' }),
        frameBox(
          '#B45309',
          cardRow([
            {
              bg: '#1E293B',
              radius: '14px',
              content: [
                p([txt('01 · Belanja Modal', { bold: true, color: '#FBBF24', fontSize: '10.5pt' })], 'center'),
                p([txt('Persetujuan otomasi gudang sentral sebesar Rp 12 Miliar dari kas internal.', { color: '#FFFFFF', fontSize: '9.5pt' })], 'center'),
              ],
            },
            {
              bg: '#1E293B',
              radius: '14px',
              content: [
                p([txt('02 · Efisiensi Pasok', { bold: true, color: '#FBBF24', fontSize: '10.5pt' })], 'center'),
                p([txt('Negosiasi kontrak logistik lintas pulau guna menekan biaya distribusi 8%.', { color: '#FFFFFF', fontSize: '9.5pt' })], 'center'),
              ],
            },
            {
              bg: '#1E293B',
              radius: '14px',
              content: [
                p([txt('03 · Tata Kelola', { bold: true, color: '#FBBF24', fontSize: '10.5pt' })], 'center'),
                p([txt('Penyelesaian audit kepatuhan sistem informasi sebelum akhir kuartal pertama.', { color: '#FFFFFF', fontSize: '9.5pt' })], 'center'),
              ],
            },
          ])
        ),
      ],
      [
        eyebrow('PENUTUP & PENGESAHAN', '#B45309'),
        h2('Pengendalian Risiko & Persetujuan Dewan', { color: '#1E293B' }),
        cardRow([
          {
            bg: '#FFFFFF',
            borderColor: '#E5DACB',
            radius: '14px',
            content: [
              p([txt('Prinsip Kehati-hatian Kas', { bold: true, color: '#B45309', fontSize: '11pt' })]),
              bullets([
                'Ekspansi wilayah baru diprioritaskan memakai kas internal positif.',
                'Cadangan likuiditas dijaga minimal untuk 6 bulan beban operasional.',
              ]),
            ],
          },
          {
            bg: '#1E293B',
            radius: '14px',
            content: [
              p([txt('TERIMA KASIH DEWAN KOMISARIS', { bold: true, color: '#FBBF24', fontSize: '9.5pt' })]),
              p([txt('Laporan keuangan rinci dan lampiran audit tersedia bagi pemegang saham.', { color: '#FFFFFF', fontSize: '10pt' })]),
              p([txt('sekretaris.perusahaan@korporasi.co.id', { bold: true, color: '#CBD5E1', fontSize: '9.5pt' })]),
            ],
          },
        ]),
      ],
    ],
  },

  /* -------------------------------------------------------------------------
   * 10. KAJIAN KEBIJAKAN (Crimson Editorial Monograph · Quadrant + Impact Curve)
   * ----------------------------------------------------------------------- */
  {
    id: 'editorial-monograf',
    name: 'Kajian Kebijakan',
    category: 'Editorial',
    tags: ['editorial', 'kebijakan', 'kajian', 'riset', 'publik', 'merah'],
    pageColor: '#FAF8F5',
    accentColor: '#991B1B',
    decorTheme: 'monograph-ivory',
    aspectRatio: '16:9',
    transition: 'fade',
    slides: [
      [
        cardRow([
          {
            bg: '#991B1B',
            radius: '14px',
            content: [
              eyebrow('BRIEF KEBIJAKAN PUBLIK · EDISI KHUSUS', '#FECACA'),
              h1('Kajian Regulasi & Strategi Implementasi', { color: '#FFFFFF', fontSize: '21pt' }),
              p([
                txt(
                  'Sintesis bukti empiris untuk perumusan kebijakan terukur, akuntabel, dan minim beban administratif bagi pelaku.',
                  { color: '#FEE2E2', fontSize: '10pt' }
                ),
              ]),
              p([txt('Pusat Kajian Strategis · Ringkasan Eksekutif', { bold: true, color: '#FFFFFF', fontSize: '9.5pt' })]),
            ],
          },
          {
            bg: '#FFFFFF',
            borderColor: '#E5DEC9',
            radius: '14px',
            content: [
              svgMatrixQuad({
                title: 'Peta Opsi Intervensi Kebijakan',
                quads: [
                  { tag: 'Opsi A', label: 'Regulasi Bertahap' },
                  { tag: 'Rekomendasi', label: 'Insentif + Standar', active: true },
                  { tag: 'Opsi C', label: 'Sukarela Industri' },
                  { tag: 'Opsi D', label: 'Status Quo' },
                ],
                bg: '#FFFFFF',
                cardBg: '#FAF8F5',
                border: '#E5DEC9',
                ink: '#1E293B',
                muted: '#64748B',
                accent: '#991B1B',
                accentSoft: '#FEF2F2',
              }),
            ],
          },
        ]),
      ],
      [
        eyebrow('ANALISIS DAMPAK', '#991B1B'),
        h2('Proyeksi Kepatuhan & Efek Ekonomi Daerah', { color: '#1E293B' }),
        cardRow([
          {
            bg: '#FFFFFF',
            borderColor: '#E5DEC9',
            radius: '12px',
            content: [
              svgAreaTrend({
                title: 'Indeks Kepatuhan Sektor (%)',
                badge: '+46 Poin',
                points: [
                  { label: 'Thn 0', value: 42 },
                  { label: 'Thn 1', value: 64 },
                  { label: 'Thn 2', value: 79 },
                  { label: 'Thn 3', value: 88 },
                ],
                bg: '#FFFFFF',
                border: '#E5DEC9',
                ink: '#1E293B',
                muted: '#64748B',
                stroke: '#991B1B',
                fillTint: 'rgba(153, 27, 27, 0.12)',
              }),
            ],
          },
          {
            bg: '#FFFFFF',
            borderColor: '#E5DEC9',
            radius: '12px',
            content: [
              p([txt('Temuan Kunci Evaluasi', { bold: true, color: '#991B1B', fontSize: '11pt' })]),
              bullets([
                'Kombinasi insentif & standar pelaporan tunggal mendorong adopsi UMKM.',
                'Masa transisi 12 bulan menekan risiko gangguan rantai distribusi lokal.',
                'Dasbor kinerja terbuka memperkuat kepercayaan lintas instansi.',
              ]),
            ],
          },
        ]),
      ],
      [
        eyebrow('PERBANDINGAN SKENARIO', '#991B1B'),
        h2('Evaluasi Biaya, Manfaat & Kelayakan Regulasi', { color: '#1E293B' }),
        dataTable(
          ['Skenario', 'Beban Admin', 'Kecepatan Dampak', 'Kelayakan'],
          [
            ['Status Quo (Tanpa Revisi)', 'Rendah', 'Stagnan / Kesenjangan Naik', 'Tidak Direkomendasikan'],
            ['Insentif + Standar Terukur', 'Moderat', 'Cepat & Berkelanjutan', 'Rekomendasi Utama'],
            ['Mandat Ketat Seketika', 'Tinggi', 'Rentan Resistensi Lapangan', 'Alternatif Cadangan'],
          ],
          { headerBg: '#991B1B', headerText: '#FFFFFF' }
        ),
        pillBadge('Skenario Insentif + Standar memaksimalkan kepatuhan tanpa membebani pelaku kecil', {
          shape: 'outline-pill',
          bgColor: '#FEF2F2',
          borderColor: '#991B1B',
          textColor: '#991B1B',
          fontSize: '9.5pt',
        }),
      ],
      [
        eyebrow('PILAR REKOMENDASI', '#991B1B'),
        h2('Tiga Langkah Prioritas Pembuat Aturan', { color: '#1E293B' }),
        cardRow([
          {
            bg: '#991B1B',
            radius: '16px',
            content: [
              svgCircleBadge('compass', '#D97706', '#FFFFFF'),
              p([txt('Transisi 12 Bulan', { bold: true, color: '#FFFFFF', fontSize: '11pt' })], 'center'),
              p([txt('Penerapan bertahap dimulai dari tiga provinsi percontohan utama.', { color: '#FEE2E2', fontSize: '9.5pt' })], 'center'),
            ],
          },
          {
            bg: '#991B1B',
            radius: '16px',
            content: [
              svgCircleBadge('book', '#D97706', '#FFFFFF'),
              p([txt('Pedoman Terbuka', { bold: true, color: '#FFFFFF', fontSize: '11pt' })], 'center'),
              p([txt('Templat pelaporan tunggal bebas duplikasi antar lembaga daerah.', { color: '#FEE2E2', fontSize: '9.5pt' })], 'center'),
            ],
          },
          {
            bg: '#991B1B',
            radius: '16px',
            content: [
              svgCircleBadge('chart', '#D97706', '#FFFFFF'),
              p([txt('Pemantauan Publik', { bold: true, color: '#FFFFFF', fontSize: '11pt' })], 'center'),
              p([txt('Indeks kepatuhan dievaluasi setiap kuartal berdasarkan data riil.', { color: '#FEE2E2', fontSize: '9.5pt' })], 'center'),
            ],
          },
        ]),
      ],
      [
        eyebrow('PETA JALAN PENERAPAN', '#991B1B'),
        h2('Tahapan Konsultasi Hingga Pengesahan', { color: '#1E293B' }),
        svgRoadmapTimeline({
          steps: [
            { phase: 'Tahap 01', title: 'Konsultasi Publik', detail: 'Serap masukan pemangku kepentingan' },
            { phase: 'Tahap 02', title: 'Uji Coba Wilayah', detail: 'Validasi regulasi di 3 provinsi' },
            { phase: 'Tahap 03', title: 'Adopsi Nasional', detail: 'Evaluasi dampak setiap kuartal' },
          ],
          bg: '#FFFFFF',
          cardBg: '#FAF8F5',
          border: '#E5DEC9',
          ink: '#1E293B',
          muted: '#64748B',
          accent: '#991B1B',
        }),
        pillBadge('Arsip Naskah Kebijakan: kajian.institusi.or.id · redaksi@institusi.or.id', {
          shape: 'pill',
          bgColor: '#991B1B',
          textColor: '#FFFFFF',
          fontSize: '9.8pt',
        }),
      ],
    ],
  },

  /* -------------------------------------------------------------------------
   * 11. MINIMALIS (Zurich Monochrome + Electric Cobalt Studio Split)
   * ----------------------------------------------------------------------- */
  {
    id: 'editorial-minimal',
    name: 'Minimalis',
    category: 'Editorial',
    tags: ['editorial', 'minimalis', 'swiss', 'bersih', 'modern', 'putih'],
    pageColor: '#FFFFFF',
    accentColor: '#111827',
    decorTheme: 'swiss-minimal',
    aspectRatio: '16:9',
    transition: 'none',
    slides: [
      [
        cardRow([
          {
            bg: '#111827',
            radius: '12px',
            content: [
              eyebrow('EDISI STUDIO SWISS · 2026', '#60A5FA'),
              h1('Kejelasan Struktur & Komunikasi Modern', { color: '#FFFFFF', fontSize: '21pt' }),
              p([
                txt(
                  'Pendekatan minimalis berstandar grid presisi yang mengutamakan keterbacaan instan, ruang putih seimbang, dan satu gagasan utama per slide.',
                  { color: '#D1D5DB', fontSize: '10pt' }
                ),
              ]),
              p([txt('Tim Kreatif & Strategi Cakrawala', { bold: true, color: '#FFFFFF', fontSize: '9.5pt' })]),
            ],
          },
          {
            bg: '#F8FAFC',
            borderColor: '#E2E8F0',
            radius: '12px',
            content: [
              svgHeroGraphic({
                motif: 'swiss',
                bg: '#F8FAFC',
                primary: '#111827',
                accent: '#2563EB',
                ink: '#111827',
                border: '#E2E8F0',
              }),
            ],
          },
        ]),
      ],
      [
        eyebrow('01 · PRINSIP KOMPOSISI', '#2563EB'),
        h2('Tiga Pilar Desain Bersih Tanpa Noise', { color: '#111827' }),
        cardRow([
          {
            bg: '#FFFFFF',
            borderColor: '#E5E7EB',
            radius: '10px',
            content: [
              p([txt('Standar Keterbacaan Tinggi', { bold: true, color: '#111827', fontSize: '11pt' })]),
              bullets([
                'Satu pesan inti per slide dengan skala ukuran judul dan isi yang kontras.',
                'Data disajikan melalui visual grafik ringkas daripada paragraf panjang.',
                'Satu warna aksen biru dipakai konsisten untuk mengarahkan fokus.',
              ]),
            ],
          },
          {
            bg: '#F8FAFC',
            borderColor: '#E2E8F0',
            radius: '10px',
            content: [
              svgMetricRings({
                title: 'Efisiensi Pindai Visual Audiens',
                items: [
                  { label: 'Kejelasan', sub: 'Tes Audiens', pct: 96, display: '96%', color: '#111827' },
                  { label: 'Kecepatan', sub: 'Tangkap Pesan', pct: 91, display: '91%', color: '#2563EB' },
                ],
                bg: '#F8FAFC',
                border: '#E2E8F0',
                ink: '#111827',
                muted: '#64748B',
                track: '#E2E8F0',
              }),
            ],
          },
        ]),
      ],
      [
        eyebrow('02 · STANDAR EKSEKUSI', '#2563EB'),
        h2('Matriks Konsistensi Lintas Slide', { color: '#111827' }),
        dataTable(
          ['Pilar Kerja', 'Fokus Aksi', 'Ukuran Standar', 'Status'],
          [
            ['Tipografi', 'Hierarki judul, subjudul, dan poin', 'Skala 22pt / 11pt / 9.5pt', 'Aktif'],
            ['Grafik Data', 'Angka besar dan label singkat', 'Maksimal 4 kategori per bagan', 'Selesai'],
            ['Keseimbangan Ruang', 'Margin empat sisi simetris', 'Minimal 35% ruang putih', 'Aktif'],
            ['Ekspor Lintas Media', 'Tajam di proyektor & cetak PDF', 'Vektor resolusi penuh', 'Siap'],
          ],
          { headerBg: '#111827', headerText: '#FFFFFF' }
        ),
      ],
      [
        eyebrow('03 · PENERAPAN FLEKSIBEL', '#2563EB'),
        h2('Cocok Untuk Tiga Kebutuhan Utama', { color: '#111827' }),
        cardRow([
          {
            bg: '#FFFFFF',
            borderColor: '#111827',
            radius: '12px',
            content: [
              p([txt('Presentasi Direksi', { bold: true, color: '#111827', fontSize: '11pt' })], 'center'),
              bullets([
                'Fokus pada keputusan strategis tanpa hiasan berlebih.',
                'Cocok untuk rapat pengambilan keputusan singkat.',
              ]),
            ],
          },
          {
            bg: '#FFFFFF',
            borderColor: '#2563EB',
            radius: '12px',
            content: [
              p([txt('Peluncuran Produk', { bold: true, color: '#2563EB', fontSize: '11pt' })], 'center'),
              bullets([
                'Menyorot kapabilitas utama dengan kontras hitam-putih tajam.',
                'Memberi ruang lega untuk pratinjau antarmuka.',
              ]),
            ],
          },
          {
            bg: '#FFFFFF',
            borderColor: '#111827',
            radius: '12px',
            content: [
              p([txt('Dokumen Cetak PDF', { bold: true, color: '#111827', fontSize: '11pt' })], 'center'),
              bullets([
                'Hemat tinta saat dicetak maupun dibagikan sebagai hand-out.',
                'Struktur grid tetap utuh pada ukuran layar 16:9.',
              ]),
            ],
          },
        ]),
      ],
      [
        eyebrow('04 · PENUTUP STUDIO', '#2563EB'),
        h2('Terima Kasih & Diskusi Terbuka', { color: '#111827' }),
        cardRow([
          {
            bg: '#111827',
            radius: '12px',
            content: [
              p([txt('FILOSOFI DESAIN', { bold: true, color: '#60A5FA', fontSize: '9pt' })]),
              p([
                txt(
                  'Kesederhanaan bukanlah pengurangan makna, melainkan pemusatan perhatian pada hal yang paling menentukan keputusan.',
                  { bold: true, color: '#FFFFFF', fontSize: '11pt' }
                ),
              ]),
            ],
          },
          {
            bg: '#F8FAFC',
            borderColor: '#CBD5E1',
            radius: '12px',
            content: [
              p([txt('KONTAK & ARSIP STUDIO', { bold: true, color: '#111827', fontSize: '9.5pt' })]),
              p([txt('Website: www.studio-cakrawala.id', { bold: true, color: '#2563EB', fontSize: '10pt' })]),
              p([txt('Email: halo@studio-cakrawala.id', { color: '#334155', fontSize: '10pt' })]),
            ],
          },
        ]),
      ],
    ],
  },
];
