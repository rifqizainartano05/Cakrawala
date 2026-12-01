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

function eyebrow(
  label: string,
  color: string,
  align: 'left' | 'center' = 'left'
): JSONContent {
  return {
    type: 'paragraph',
    attrs: { textAlign: align },
    content: [txt(label.toUpperCase(), { bold: true, color, fontSize: '9pt' })],
  };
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

function bullets(items: string[], color?: string): JSONContent {
  return {
    type: 'bulletList',
    content: items.map((item) => ({
      type: 'listItem',
      content: [p(color ? [txt(item, { color })] : item)],
    })),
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
    },
    content: [
      {
        type: 'paragraph',
        attrs: { textAlign: 'center' },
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
  const headerBg = opts?.headerBg;
  const headerText = opts?.headerText;
  const cellText = opts?.cellText;
  return {
    type: 'table',
    content: [
      {
        type: 'tableRow',
        content: headers.map((h) => ({
          type: 'tableHeader',
          attrs: headerBg ? { backgroundColor: headerBg } : undefined,
          content: [
            p([
              txt(h, {
                bold: true,
                fontSize: '10pt',
                ...(headerText ? { color: headerText } : {}),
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
                fontSize: '10pt',
                ...(cellText ? { color: cellText } : {}),
              }),
            ]),
          ],
        })),
      })),
    ],
  };
}

/* ============================================================================
 * Vector SVG Studio Visual Builders (Data Charts, Rings, Diagrams & Artworks)
 * Clean geometric precision: zero raster noise, crisp at every DPI & zoom.
 * ========================================================================== */

function escXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function svgImg(
  svgMarkup: string,
  widthPct = '100%',
  align: 'left' | 'center' | 'right' = 'center',
  alt = 'Visual slide'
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

function svgBarChart(opts: {
  title: string;
  subtitle: string;
  bars: Array<{ label: string; value: number; display: string; highlight?: boolean }>;
  bg: string;
  surfaceBorder: string;
  ink: string;
  muted: string;
  primary: string;
  accent: string;
  wide?: boolean;
}): JSONContent {
  const W = opts.wide ? 760 : 420;
  const H = opts.wide ? 172 : 220;
  const padX = 28;
  const plotTop = 58;
  const plotBottom = H - 34;
  const plotH = plotBottom - plotTop;
  const maxVal = Math.max(...opts.bars.map((b) => b.value), 1);
  const count = opts.bars.length;
  const plotW = W - padX * 2;
  const gap = Math.min(28, Math.max(12, Math.floor(plotW / (count * 3))));
  const barW = Math.floor((plotW - gap * (count - 1)) / count);

  const gridLines = [0.33, 0.66, 1]
    .map((f) => {
      const y = Math.round(plotBottom - f * plotH);
      return `<line x1="${padX}" y1="${y}" x2="${W - padX}" y2="${y}" stroke="${opts.surfaceBorder}" stroke-dasharray="3 3" stroke-width="1"/>`;
    })
    .join('');

  const barsMarkup = opts.bars
    .map((b, i) => {
      const h = Math.max(12, Math.round((b.value / maxVal) * (plotH - 12)));
      const x = padX + i * (barW + gap);
      const y = plotBottom - h;
      const fill = b.highlight ? opts.accent : opts.primary;
      const opacity = b.highlight ? '1' : '0.82';
      return `
        <rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="4" fill="${fill}" fill-opacity="${opacity}"/>
        <text x="${x + barW / 2}" y="${y - 6}" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="11" font-weight="700" fill="${b.highlight ? opts.accent : opts.ink}">${escXml(b.display)}</text>
        <text x="${x + barW / 2}" y="${H - 13}" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="10.5" font-weight="600" fill="${opts.muted}">${escXml(b.label)}</text>
      `;
    })
    .join('');

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">
      <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="10" fill="${opts.bg}" stroke="${opts.surfaceBorder}" stroke-width="1"/>
      <text x="${padX}" y="26" font-family="system-ui, -apple-system, sans-serif" font-size="12.5" font-weight="700" fill="${opts.ink}">${escXml(opts.title)}</text>
      <text x="${padX}" y="42" font-family="system-ui, -apple-system, sans-serif" font-size="10" fill="${opts.muted}">${escXml(opts.subtitle)}</text>
      ${gridLines}
      <line x1="${padX}" y1="${plotBottom}" x2="${W - padX}" y2="${plotBottom}" stroke="${opts.surfaceBorder}" stroke-width="1.25"/>
      ${barsMarkup}
    </svg>
  `;
  return svgImg(svg, '100%', 'center', opts.title);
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
  const W = 420;
  const H = 220;
  const count = opts.items.length;
  const r = count === 3 ? 34 : 40;
  const circ = 2 * Math.PI * r;
  const colW = (W - 32) / count;

  const rings = opts.items
    .map((item, idx) => {
      const cx = Math.round(16 + colW * idx + colW / 2);
      const cy = 108;
      const filled = Math.max(0, Math.min(1, item.pct / 100)) * circ;
      return `
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${opts.track}" stroke-width="8"/>
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${item.color}" stroke-width="8" stroke-linecap="round" stroke-dasharray="${filled.toFixed(1)} ${circ.toFixed(1)}" transform="rotate(-90 ${cx} ${cy})"/>
        <text x="${cx}" y="${cy + 5}" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="15" font-weight="800" fill="${opts.ink}">${escXml(item.display)}</text>
        <text x="${cx}" y="${cy + r + 24}" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="11" font-weight="700" fill="${opts.ink}">${escXml(item.label)}</text>
        <text x="${cx}" y="${cy + r + 39}" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="9.5" fill="${opts.muted}">${escXml(item.sub)}</text>
      `;
    })
    .join('');

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">
      <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="10" fill="${opts.bg}" stroke="${opts.border}" stroke-width="1"/>
      <text x="22" y="29" font-family="system-ui, -apple-system, sans-serif" font-size="12" font-weight="700" fill="${opts.ink}">${escXml(opts.title)}</text>
      <line x1="22" y1="42" x2="${W - 22}" y2="42" stroke="${opts.border}" stroke-width="1"/>
      ${rings}
    </svg>
  `;
  return svgImg(svg, '100%', 'center', opts.title);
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
  const W = 420;
  const H = 225;
  const left = 30;
  const right = W - 26;
  const top = 66;
  const bottom = H - 34;
  const spanX = right - left;
  const minV = Math.min(...opts.points.map((pt) => pt.value));
  const maxV = Math.max(...opts.points.map((pt) => pt.value));
  const range = Math.max(1, maxV - minV);

  const coords = opts.points.map((pt, i) => {
    const x = left + (i / Math.max(1, opts.points.length - 1)) * spanX;
    const y = bottom - ((pt.value - minV) / range) * (bottom - top - 16) - 10;
    return { x: Math.round(x), y: Math.round(y), label: pt.label };
  });

  const linePath = coords
    .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.y}`)
    .join(' ');
  const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${bottom} L ${coords[0].x} ${bottom} Z`;

  const dots = coords
    .map(
      (c, i) => `
      <circle cx="${c.x}" cy="${c.y}" r="${i === coords.length - 1 ? 5.5 : 4}" fill="${opts.bg}" stroke="${opts.stroke}" stroke-width="2.5"/>
      <text x="${c.x}" y="${H - 13}" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="10" font-weight="600" fill="${opts.muted}">${escXml(c.label)}</text>
    `
    )
    .join('');

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">
      <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="10" fill="${opts.bg}" stroke="${opts.border}" stroke-width="1"/>
      <text x="24" y="28" font-family="system-ui, -apple-system, sans-serif" font-size="12" font-weight="700" fill="${opts.ink}">${escXml(opts.title)}</text>
      <rect x="${W - 118}" y="14" width="96" height="22" rx="11" fill="${opts.fillTint}" stroke="${opts.stroke}" stroke-opacity="0.45"/>
      <text x="${W - 70}" y="29" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="10.5" font-weight="700" fill="${opts.stroke}">${escXml(opts.badge)}</text>
      <line x1="${left}" y1="${Math.round((top + bottom) / 2)}" x2="${right}" y2="${Math.round((top + bottom) / 2)}" stroke="${opts.border}" stroke-dasharray="3 4"/>
      <line x1="${left}" y1="${bottom}" x2="${right}" y2="${bottom}" stroke="${opts.border}" stroke-width="1.2"/>
      <path d="${areaPath}" fill="${opts.fillTint}"/>
      <path d="${linePath}" fill="none" stroke="${opts.stroke}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      ${dots}
    </svg>
  `;
  return svgImg(svg, '100%', 'center', opts.title);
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
  const H = 160;
  const pad = 20;
  const count = opts.steps.length;
  const gap = 16;
  const cardW = Math.floor((W - pad * 2 - gap * (count - 1)) / count);

  const trackLineY = 24;
  const items = opts.steps
    .map((s, idx) => {
      const x = pad + idx * (cardW + gap);
      const nodeX = x + 18;
      return `
        <circle cx="${nodeX}" cy="${trackLineY}" r="11" fill="${opts.accent}"/>
        <text x="${nodeX}" y="${trackLineY + 4}" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="10.5" font-weight="800" fill="#FFFFFF">${idx + 1}</text>
        <rect x="${x}" y="46" width="${cardW}" height="96" rx="8" fill="${opts.cardBg}" stroke="${opts.border}" stroke-width="1"/>
        <rect x="${x}" y="46" width="${cardW}" height="4" rx="2" fill="${opts.accent}"/>
        <text x="${x + 14}" y="70" font-family="system-ui, -apple-system, sans-serif" font-size="9.5" font-weight="700" fill="${opts.accent}">${escXml(s.phase.toUpperCase())}</text>
        <text x="${x + 14}" y="92" font-family="system-ui, -apple-system, sans-serif" font-size="13" font-weight="700" fill="${opts.ink}">${escXml(s.title)}</text>
        <text x="${x + 14}" y="114" font-family="system-ui, -apple-system, sans-serif" font-size="10.5" fill="${opts.muted}">${escXml(s.detail)}</text>
      `;
    })
    .join('');

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">
      <rect width="${W}" height="${H}" rx="10" fill="${opts.bg}"/>
      <line x1="${pad + 18}" y1="${trackLineY}" x2="${W - pad - cardW + 18}" y2="${trackLineY}" stroke="${opts.border}" stroke-width="2"/>
      ${items}
    </svg>
  `;
  return svgImg(svg, '100%', 'center', 'Roadmap Timeline');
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
  const W = 420;
  const H = 225;
  const boxW = 180;
  const boxH = 74;
  const positions = [
    { x: 24, y: 50 },
    { x: 216, y: 50 },
    { x: 24, y: 134 },
    { x: 216, y: 134 },
  ];
  const cells = opts.quads
    .map((q, i) => {
      const pos = positions[i];
      const active = Boolean(q.active);
      return `
        <rect x="${pos.x}" y="${pos.y}" width="${boxW}" height="${boxH}" rx="8" fill="${active ? opts.accentSoft : opts.cardBg}" stroke="${active ? opts.accent : opts.border}" stroke-width="${active ? 1.5 : 1}"/>
        <text x="${pos.x + 14}" y="${pos.y + 24}" font-family="system-ui, -apple-system, sans-serif" font-size="9.5" font-weight="700" fill="${active ? opts.accent : opts.muted}">${escXml(q.tag.toUpperCase())}</text>
        <text x="${pos.x + 14}" y="${pos.y + 48}" font-family="system-ui, -apple-system, sans-serif" font-size="12" font-weight="700" fill="${opts.ink}">${escXml(q.label)}</text>
      `;
    })
    .join('');

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">
      <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="10" fill="${opts.bg}" stroke="${opts.border}" stroke-width="1"/>
      <text x="24" y="29" font-family="system-ui, -apple-system, sans-serif" font-size="12" font-weight="700" fill="${opts.ink}">${escXml(opts.title)}</text>
      <line x1="210" y1="48" x2="210" y2="210" stroke="${opts.border}" stroke-dasharray="3 3"/>
      <line x1="22" y1="129" x2="398" y2="129" stroke="${opts.border}" stroke-dasharray="3 3"/>
      ${cells}
    </svg>
  `;
  return svgImg(svg, '100%', 'center', opts.title);
}

function svgHeroArtwork(opts: {
  motif: 'academic' | 'cad' | 'editorial' | 'modular' | 'swiss';
  bg: string;
  primary: string;
  accent: string;
  ink: string;
  border: string;
}): JSONContent {
  const W = 420;
  const H = 235;
  let inner = '';

  if (opts.motif === 'academic') {
    inner = `
      <rect x="26" y="24" width="168" height="106" rx="8" fill="${opts.primary}"/>
      <circle cx="78" cy="77" r="28" fill="#FFFFFF" fill-opacity="0.16"/>
      <circle cx="114" cy="77" r="28" fill="${opts.accent}"/>
      <text x="42" y="114" font-family="system-ui, sans-serif" font-size="10.5" font-weight="700" fill="#FFFFFF">KERANGKA ILMIAH</text>
      <rect x="208" y="24" width="186" height="50" rx="8" fill="#FFFFFF" stroke="${opts.border}"/>
      <text x="224" y="47" font-family="system-ui, sans-serif" font-size="9.5" font-weight="700" fill="${opts.accent}">VALIDITAS EMPIRIS</text>
      <text x="224" y="63" font-family="system-ui, sans-serif" font-size="12" font-weight="700" fill="${opts.ink}">n = 180 Responden</text>
      <rect x="208" y="84" width="186" height="46" rx="8" fill="#FFFFFF" stroke="${opts.border}"/>
      <rect x="224" y="102" width="110" height="8" rx="4" fill="${opts.primary}"/>
      <rect x="342" y="102" width="36" height="8" rx="4" fill="${opts.accent}"/>
      <rect x="26" y="144" width="368" height="68" rx="8" fill="#FFFFFF" stroke="${opts.border}"/>
      <path d="M 48 190 L 128 172 L 210 180 L 292 158 L 372 164" fill="none" stroke="${opts.primary}" stroke-width="3" stroke-linecap="round"/>
      <circle cx="292" cy="158" r="5" fill="${opts.accent}"/>
      <text x="48" y="164" font-family="system-ui, sans-serif" font-size="9.5" font-weight="700" fill="${opts.ink}">INDEKS CAPAIAN PEMBELAJARAN</text>
    `;
  } else if (opts.motif === 'cad') {
    inner = `
      <defs>
        <pattern id="cad-m" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M 24 0 L 0 0 0 24" fill="none" stroke="${opts.border}" stroke-width="0.8"/>
        </pattern>
      </defs>
      <rect width="${W}" height="${H}" rx="10" fill="url(#cad-m)"/>
      <line x1="126" y1="74" x2="226" y2="74" stroke="${opts.primary}" stroke-width="2" stroke-dasharray="4 3"/>
      <line x1="126" y1="158" x2="226" y2="158" stroke="${opts.accent}" stroke-width="2"/>
      <line x1="292" y1="98" x2="292" y2="132" stroke="${opts.primary}" stroke-width="2"/>
      <rect x="26" y="44" width="122" height="58" rx="8" fill="#0F172A" stroke="${opts.primary}" stroke-width="1.5"/>
      <text x="40" y="69" font-family="system-ui, sans-serif" font-size="9.5" font-weight="700" fill="${opts.primary}">LAYANAN INTI</text>
      <text x="40" y="88" font-family="system-ui, sans-serif" font-size="12" font-weight="700" fill="${opts.ink}">API Gateway v4</text>
      <rect x="226" y="44" width="166" height="58" rx="8" fill="#0F172A" stroke="${opts.border}" stroke-width="1.5"/>
      <text x="242" y="69" font-family="system-ui, sans-serif" font-size="9.5" font-weight="700" fill="${opts.accent}">STATUS RILIS</text>
      <text x="242" y="88" font-family="system-ui, sans-serif" font-size="12" font-weight="700" fill="${opts.ink}">99,98% Uptime</text>
      <rect x="26" y="130" width="122" height="58" rx="8" fill="#0F172A" stroke="${opts.border}" stroke-width="1.5"/>
      <text x="40" y="155" font-family="system-ui, sans-serif" font-size="9.5" font-weight="700" fill="${opts.primary}">THROUGHPUT</text>
      <text x="40" y="174" font-family="system-ui, sans-serif" font-size="12" font-weight="700" fill="${opts.ink}">14 ms Latensi</text>
      <rect x="226" y="130" width="166" height="58" rx="8" fill="#0F172A" stroke="${opts.accent}" stroke-width="1.5"/>
      <text x="242" y="155" font-family="system-ui, sans-serif" font-size="9.5" font-weight="700" fill="${opts.accent}">TARGET SPRINT</text>
      <text x="242" y="174" font-family="system-ui, sans-serif" font-size="12" font-weight="700" fill="${opts.ink}">0 Regresi Kritis</text>
    `;
  } else if (opts.motif === 'editorial') {
    inner = `
      <rect x="28" y="24" width="224" height="186" rx="8" fill="#FFFFFF" stroke="${opts.border}"/>
      <path d="M 52 210 L 52 104 A 88 88 0 0 1 228 104 L 228 210 Z" fill="${opts.primary}" fill-opacity="0.12"/>
      <path d="M 80 210 L 80 124 A 60 60 0 0 1 200 124 L 200 210 Z" fill="${opts.primary}"/>
      <circle cx="140" cy="148" r="22" fill="${opts.accent}"/>
      <rect x="268" y="24" width="124" height="86" rx="8" fill="#FFFFFF" stroke="${opts.border}"/>
      <text x="284" y="54" font-family="system-ui, sans-serif" font-size="22" font-weight="800" fill="${opts.primary}">01–14</text>
      <text x="284" y="74" font-family="system-ui, sans-serif" font-size="10" font-weight="700" fill="${opts.ink}">Pertemuan</text>
      <text x="284" y="90" font-family="system-ui, sans-serif" font-size="9.5" fill="#64748B">Silabus Terstruktur</text>
      <rect x="268" y="122" width="124" height="88" rx="8" fill="${opts.primary}"/>
      <text x="284" y="154" font-family="system-ui, sans-serif" font-size="18" font-weight="800" fill="#FFFFFF">3 SKS</text>
      <text x="284" y="175" font-family="system-ui, sans-serif" font-size="10" fill="#FED7AA">Kajian &amp; Seminar</text>
    `;
  } else if (opts.motif === 'modular') {
    inner = `
      <rect x="26" y="24" width="114" height="186" rx="8" fill="#FFFFFF" stroke="${opts.border}"/>
      <rect x="42" y="138" width="82" height="54" rx="5" fill="${opts.primary}"/>
      <rect x="42" y="92" width="82" height="36" rx="5" fill="${opts.accent}" fill-opacity="0.85"/>
      <rect x="42" y="46" width="82" height="36" rx="5" fill="${opts.border}"/>
      <text x="48" y="170" font-family="system-ui, sans-serif" font-size="11" font-weight="700" fill="#FFFFFF">TAHAP 1–3</text>
      <rect x="154" y="24" width="240" height="88" rx="8" fill="#FFFFFF" stroke="${opts.border}"/>
      <text x="172" y="54" font-family="system-ui, sans-serif" font-size="10" font-weight="700" fill="${opts.primary}">KOMPOSISI PELATIHAN</text>
      <rect x="172" y="70" width="144" height="12" rx="6" fill="${opts.primary}"/>
      <rect x="322" y="70" width="54" height="12" rx="6" fill="${opts.accent}"/>
      <text x="172" y="98" font-family="system-ui, sans-serif" font-size="9.5" fill="${opts.ink}">75% Simulasi Praktik  |  25% Kerangka</text>
      <rect x="154" y="124" width="240" height="86" rx="8" fill="${opts.primary}"/>
      <text x="172" y="156" font-family="system-ui, sans-serif" font-size="11" font-weight="700" fill="#ECFDF5">TARGET OUTCOME</text>
      <text x="172" y="178" font-family="system-ui, sans-serif" font-size="14" font-weight="800" fill="#FFFFFF">Siap Eksekusi Lapangan</text>
    `;
  } else {
    inner = `
      <rect x="26" y="24" width="176" height="186" fill="#FFFFFF" stroke="${opts.border}"/>
      <rect x="26" y="24" width="176" height="7" fill="${opts.primary}"/>
      <text x="42" y="64" font-family="system-ui, sans-serif" font-size="30" font-weight="800" fill="${opts.ink}">01</text>
      <line x1="42" y1="82" x2="182" y2="82" stroke="${opts.border}"/>
      <text x="42" y="108" font-family="system-ui, sans-serif" font-size="10.5" font-weight="700" fill="${opts.accent}">STRUKTUR GRID SWISS</text>
      <text x="42" y="130" font-family="system-ui, sans-serif" font-size="10" fill="#64748B">Tipografi Presisi</text>
      <text x="42" y="148" font-family="system-ui, sans-serif" font-size="10" fill="#64748B">Hirarki Visual Jernih</text>
      <rect x="218" y="24" width="176" height="86" fill="${opts.ink}"/>
      <text x="234" y="60" font-family="system-ui, sans-serif" font-size="10" font-weight="700" fill="#94A3B8">RASIO KANVAS</text>
      <text x="234" y="86" font-family="system-ui, sans-serif" font-size="18" font-weight="800" fill="#FFFFFF">16 : 9 Studio</text>
      <rect x="218" y="124" width="176" height="86" fill="${opts.accent}"/>
      <text x="234" y="160" font-family="system-ui, sans-serif" font-size="10" font-weight="700" fill="#DBEAFE">PRINSIP UTAMA</text>
      <text x="234" y="186" font-family="system-ui, sans-serif" font-size="14" font-weight="800" fill="#FFFFFF">Kejelasan Tanpa Noise</text>
    `;
  }

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">
      <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="10" fill="${opts.bg}" stroke="${opts.border}" stroke-width="1"/>
      ${inner}
    </svg>
  `;
  return svgImg(svg, '100%', 'center', 'Ilustrasi Header Slide');
}

/* ============================================================================
 * 11 Curated Studio-Grade Slide Deck Templates
 * ========================================================================== */

export const SLIDE_DESIGN_TEMPLATES: SlideDesignTemplate[] = [
  /* -------------------------------------------------------------------------
   * 1. PENDIDIKAN (Swiss Cobalt & Ochre · Asymmetric Bento + Data Rings)
   * ----------------------------------------------------------------------- */
  {
    id: 'pendidikan-akademik',
    name: 'Pendidikan',
    category: 'Pendidikan',
    tags: ['pendidikan', 'akademik', 'kuliah', 'kampus', 'seminar', 'riset', 'biru'],
    pageColor: '#FFFFFF',
    accentColor: '#1E3A8A',
    decorTheme: 'bauhaus-cobalt',
    aspectRatio: '16:9',
    transition: 'fade',
    slides: [
      [
        cardRow([
          {
            bg: '#1E3A8A',
            radius: '12px',
            content: [
              eyebrow('KAJIAN AKADEMIK · SEMESTER GENAP', '#FCD34D'),
              h1('Transformasi Pembelajaran & Riset Terapan', { color: '#FFFFFF', fontSize: '20pt' }),
              p([
                txt(
                  'Pendekatan analitis berbasis bukti yang menghubungkan teori dengan studi kasus lapangan.',
                  { color: '#DBEAFE', fontSize: '10pt' }
                ),
              ]),
              p([
                txt('Tim Peneliti · Fakultas Ilmu Terapan · 2026', {
                  bold: true,
                  color: '#FFFFFF',
                  fontSize: '9pt',
                }),
              ]),
            ],
          },
          {
            bg: '#F8FAFC',
            borderColor: '#DBEAFE',
            radius: '12px',
            content: [
              svgHeroArtwork({
                motif: 'academic',
                bg: '#F8FAFC',
                primary: '#1E3A8A',
                accent: '#D97706',
                ink: '#0F172A',
                border: '#DBEAFE',
              }),
            ],
          },
        ]),
        cardRow([
          {
            bg: '#EFF6FF',
            borderColor: '#BFDBFE',
            radius: '10px',
            content: [
              p([txt('METODOLOGI', { bold: true, color: '#1E3A8A', fontSize: '8.5pt' })]),
              p([txt('Kuantitatif & Observasi', { bold: true, color: '#0F172A', fontSize: '10pt' })]),
            ],
          },
          {
            bg: '#FFFBEB',
            borderColor: '#FDE68A',
            radius: '10px',
            content: [
              p([txt('SAMPEL UJI', { bold: true, color: '#B45309', fontSize: '8.5pt' })]),
              p([txt('180 Partisipan Aktif', { bold: true, color: '#0F172A', fontSize: '10pt' })]),
            ],
          },
          {
            bg: '#EFF6FF',
            borderColor: '#BFDBFE',
            radius: '10px',
            content: [
              p([txt('KELUARAN', { bold: true, color: '#1E3A8A', fontSize: '8.5pt' })]),
              p([txt('Model Kurikulum Teruji', { bold: true, color: '#0F172A', fontSize: '10pt' })]),
            ],
          },
        ]),
      ],
      [
        eyebrow('BAGIAN 01 · EVALUASI CAPAIAN', '#1E3A8A'),
        h2('Indikator Keberhasilan & Retensi Materi', { color: '#0F172A' }),
        cardRow([
          {
            bg: '#FFFFFF',
            borderColor: '#E2E8F0',
            radius: '10px',
            content: [
              p([txt('Temuan Utama Lapangan', { bold: true, color: '#1E3A8A', fontSize: '12pt' })]),
              bullets([
                'Integrasi studi kasus singkat meningkatkan pemahaman konseptual secara signifikan.',
                'Umpan balik formatif mingguan menurunkan tingkat kesenjangan belajar lintas kelas.',
                'Kolaborasi kelompok kecil mempercepat penyusunan laporan analitis.',
              ]),
            ],
          },
          {
            bg: '#F8FAFC',
            borderColor: '#DBEAFE',
            radius: '10px',
            content: [
              svgMetricRings({
                title: 'Capaian Indikator Studi (%)',
                items: [
                  { label: 'Partisipasi', sub: 'Kelas Aktif', pct: 92, display: '92%', color: '#1E3A8A' },
                  { label: 'Ketuntasan', sub: 'Tugas Modul', pct: 86, display: '86%', color: '#D97706' },
                  { label: 'Retensi', sub: 'Ujian Akhir', pct: 89, display: '89%', color: '#059669' },
                ],
                bg: '#F8FAFC',
                border: '#E2E8F0',
                ink: '#0F172A',
                muted: '#64748B',
                track: '#E2E8F0',
              }),
            ],
          },
        ]),
      ],
      [
        eyebrow('BAGIAN 02 · DESAIN PENELITIAN', '#1E3A8A'),
        h2('Matriks Variabel & Instrumen Pengujian', { color: '#0F172A' }),
        dataTable(
          ['Komponen Studi', 'Pendekatan', 'Instrumen', 'Target Keluaran'],
          [
            ['Landasan Teori', 'Tinjauan Sistematis', 'Jurnal Terindeks 2021–2026', 'Kerangka Konseptual'],
            ['Pengumpulan Data', 'Survei & Observasi', 'Kuesioner Valid (n = 180)', 'Dataset Terbersih'],
            ['Uji Statistik', 'Regresi Linear Berganda', 'Analisis R & Python', 'Signifikansi α = 0,05'],
          ],
          { headerBg: '#1E3A8A', headerText: '#FFFFFF' }
        ),
        pillBadge('Seluruh instrumen telah melalui uji validitas konstruk & reliabilitas α > 0,85', {
          shape: 'outline-pill',
          bgColor: '#EFF6FF',
          borderColor: '#1E3A8A',
          textColor: '#1E3A8A',
          fontSize: '9.5pt',
        }),
      ],
      [
        eyebrow('BAGIAN 03 · PENUTUP', '#1E3A8A'),
        h2('Simpulan & Rekomendasi Lanjutan', { color: '#0F172A' }),
        cardRow([
          {
            bg: '#0F172A',
            radius: '12px',
            content: [
              p([txt('SIMPULAN UTAMA', { bold: true, color: '#FCD34D', fontSize: '9.5pt' })]),
              h2('Model Berbasis Kasus Siap Diadopsi Skala Fakultas', { color: '#FFFFFF', fontSize: '18pt' }),
              p([
                txt(
                  'Kenaikan skor pemahaman terukur konsisten di tiga kelas uji coba dengan kesiapan modul terbuka.',
                  { color: '#CBD5E1', fontSize: '10.5pt' }
                ),
              ]),
            ],
          },
          {
            bg: '#F8FAFC',
            borderColor: '#CBD5E1',
            radius: '12px',
            content: [
              p([txt('LANGKAH BERIKUTNYA', { bold: true, color: '#1E3A8A', fontSize: '9.5pt' })]),
              bullets([
                'Publikasi repositori modul pembelajaran terbuka',
                'Replikasi evaluasi pada semester berjalan',
                'Sesi tanya jawab bersama Dewan Penguji',
              ]),
              p([txt('Korespondensi: riset@institusi.ac.id', { bold: true, color: '#1E3A8A', fontSize: '10pt' })]),
            ],
          },
        ]),
      ],
    ],
  },

  /* -------------------------------------------------------------------------
   * 2. KERJAAN (Executive Studio · Asymmetric KPI Cards + Growth Curve + Bar)
   * ----------------------------------------------------------------------- */
  {
    id: 'kerja-eksekutif',
    name: 'Kerjaan',
    category: 'Kerja',
    tags: ['kerja', 'kerjaan', 'laporan', 'kpi', 'kuartal', 'evaluasi', 'kantor', 'tim'],
    pageColor: '#FFFFFF',
    accentColor: '#2563EB',
    decorTheme: 'executive-navy',
    aspectRatio: '16:9',
    transition: 'slide',
    slides: [
      [
        cardRow([
          {
            bg: '#FFFFFF',
            borderColor: '#E2E8F0',
            radius: '12px',
            content: [
              eyebrow('LAPORAN EKSEKUTIF · KUARTAL IV', '#2563EB'),
              h1('Evaluasi Kinerja & Rencana Aksi Tim', { color: '#0F172A', fontSize: '20pt' }),
              p([
                txt(
                  'Capaian target operasional, efisiensi biaya lintas divisi, dan prioritas kuartal baru.',
                  { color: '#475569', fontSize: '10pt' }
                ),
              ]),
              p([
                txt('Divisi Operasional & Strategi · 2026', {
                  bold: true,
                  color: '#0F172A',
                  fontSize: '9pt',
                }),
              ]),
            ],
          },
          {
            bg: '#0F172A',
            radius: '12px',
            content: [
              svgAreaTrend({
                title: 'Indeks Efisiensi Kinerja Tim',
                badge: '+24% YoY',
                points: [
                  { label: 'Q1', value: 74 },
                  { label: 'Q2', value: 81 },
                  { label: 'Q3', value: 89 },
                  { label: 'Q4', value: 96 },
                ],
                bg: '#0F172A',
                border: '#334155',
                ink: '#F8FAFC',
                muted: '#94A3B8',
                stroke: '#38BDF8',
                fillTint: 'rgba(56, 189, 248, 0.16)',
              }),
            ],
          },
        ]),
        cardRow([
          {
            bg: '#F8FAFC',
            borderColor: '#CBD5E1',
            radius: '10px',
            content: [
              p([txt('CAPAIAN TARGET', { bold: true, color: '#2563EB', fontSize: '8.5pt' })]),
              p([txt('118% Target Tahunan', { bold: true, color: '#0F172A', fontSize: '10.5pt' })]),
            ],
          },
          {
            bg: '#F8FAFC',
            borderColor: '#CBD5E1',
            radius: '10px',
            content: [
              p([txt('KETEPATAN SLA', { bold: true, color: '#059669', fontSize: '8.5pt' })]),
              p([txt('96,4% Tepat Waktu', { bold: true, color: '#0F172A', fontSize: '10.5pt' })]),
            ],
          },
          {
            bg: '#F8FAFC',
            borderColor: '#CBD5E1',
            radius: '10px',
            content: [
              p([txt('PENGHEMATAN', { bold: true, color: '#D97706', fontSize: '8.5pt' })]),
              p([txt('Rp 420 Jt Efisiensi', { bold: true, color: '#0F172A', fontSize: '10.5pt' })]),
            ],
          },
        ]),
      ],
      [
        eyebrow('PERBANDINGAN ANTAR DIVISI', '#2563EB'),
        h2('Realisasi Target Departemen Kuartal Ini', { color: '#0F172A' }),
        cardRow([
          {
            bg: '#F8FAFC',
            borderColor: '#E2E8F0',
            radius: '10px',
            content: [
              svgBarChart({
                title: 'Skor Penyelesaian KPI (%)',
                subtitle: 'Dibandingkan target dasar 100%',
                bars: [
                  { label: 'Produk', value: 112, display: '112%', highlight: true },
                  { label: 'Operasional', value: 104, display: '104%' },
                  { label: 'Komersial', value: 98, display: '98%' },
                  { label: 'Layanan', value: 109, display: '109%', highlight: true },
                ],
                bg: '#FFFFFF',
                surfaceBorder: '#E2E8F0',
                ink: '#0F172A',
                muted: '#64748B',
                primary: '#94A3B8',
                accent: '#2563EB',
              }),
            ],
          },
          {
            bg: '#0F172A',
            radius: '10px',
            content: [
              p([txt('SOROTAN EKSEKUSI', { bold: true, color: '#38BDF8', fontSize: '9.5pt' })]),
              bullets(
                [
                  'Otomasi alur persetujuan memangkas waktu tunggu dokumen hingga 42%.',
                  'Tim Produk & Layanan melampaui ambang kepuasan pengguna internal.',
                  'Fokus Q1: konsolidasi vendor logistik untuk optimasi biaya distribusi.',
                ],
                '#E2E8F0'
              ),
            ],
          },
        ]),
      ],
      [
        eyebrow('MANAJEMEN RISIKO & TINDAK LANJUT', '#2563EB'),
        h2('Evaluasi Hambatan & Rencana Mitigasi', { color: '#0F172A' }),
        dataTable(
          ['Area Kerja', 'Hambatan Teridentifikasi', 'Langkah Mitigasi', 'Penanggung Jawab'],
          [
            ['Operasional', 'Antrean revisi lintas divisi', 'Standar template terpusat', 'Kepala Operasional'],
            ['Infrastruktur', 'Sinkronisasi data tertunda', 'Pipeline otomatis terjadwal', 'Tim Engineering'],
            ['Kemitraan', 'Durasi review kontrak eksternal', 'SLA tinjauan maksimal 48 jam', 'Legal & Kemitraan'],
          ],
          { headerBg: '#0F172A', headerText: '#FFFFFF' }
        ),
      ],
      [
        eyebrow('RENCANA KERJA MENDATANG', '#2563EB'),
        h2('Peta Jalan Eksekusi 90 Hari Pertama', { color: '#0F172A' }),
        svgRoadmapTimeline({
          steps: [
            { phase: 'Bulan 01', title: 'Audit & Penyelarasan', detail: 'Kunci KPI baru & SLA antar tim' },
            { phase: 'Bulan 02', title: 'Otomasi Alur Kerja', detail: 'Integrasi dashboard real-time' },
            { phase: 'Bulan 03', title: 'Evaluasi Dampak', detail: 'Tinjauan hasil kuartal pertama' },
          ],
          bg: '#F8FAFC',
          cardBg: '#FFFFFF',
          border: '#CBD5E1',
          ink: '#0F172A',
          muted: '#64748B',
          accent: '#2563EB',
        }),
        pillBadge('Seluruh inisiatif siap dijalankan mulai minggu pertama kuartal baru.', {
          shape: 'pill',
          bgColor: '#0F172A',
          textColor: '#FFFFFF',
          fontSize: '10pt',
        }),
      ],
    ],
  },

  /* -------------------------------------------------------------------------
   * 3. PROYEK & SPRINT (Dark Obsidian Linear Engineering · CAD Schematic)
   * ----------------------------------------------------------------------- */
  {
    id: 'kerja-sprint',
    name: 'Proyek & Sprint',
    category: 'Kerja',
    tags: ['kerja', 'sprint', 'engineering', 'produk', 'roadmap', 'teknologi', 'gelap'],
    pageColor: '#0F172A',
    accentColor: '#38BDF8',
    decorTheme: 'obsidian-grid',
    aspectRatio: '16:9',
    transition: 'slide',
    slides: [
      [
        cardRow([
          {
            bg: '#111C33',
            borderColor: '#1E293B',
            radius: '12px',
            content: [
              eyebrow('SIKLUS RILIS Q1 · TIM PRODUK', '#38BDF8'),
              h1('Arsitektur Rilis & Kecepatan Eksekusi', { color: '#F8FAFC', fontSize: '23pt' }),
              p([
                txt(
                  'Laporan kecepatan pengembangan, stabilitas layanan inti, serta kesiapan peluncuran versi produksi.',
                  { color: '#94A3B8', fontSize: '10.5pt' }
                ),
              ]),
              p([txt('Sprint 15 · Core Platform & Integrasi', { bold: true, color: '#10B981', fontSize: '9.5pt' })]),
            ],
          },
          {
            bg: '#0B1324',
            borderColor: '#1E293B',
            radius: '12px',
            content: [
              svgHeroArtwork({
                motif: 'cad',
                bg: '#0B1324',
                primary: '#38BDF8',
                accent: '#10B981',
                ink: '#F8FAFC',
                border: '#1E293B',
              }),
            ],
          },
        ]),
      ],
      [
        eyebrow('METRIK KECEPATAN TIM', '#38BDF8'),
        h2('Konsistensi Velocity & Stabilitas Sistem', { color: '#F8FAFC' }),
        cardRow([
          {
            bg: '#1E293B',
            borderColor: '#334155',
            radius: '10px',
            content: [
              svgBarChart({
                title: 'Story Points Terselesaikan',
                subtitle: 'Target kapasitas 45 poin per sprint',
                bars: [
                  { label: 'S-12', value: 40, display: '40' },
                  { label: 'S-13', value: 44, display: '44' },
                  { label: 'S-14', value: 46, display: '46' },
                  { label: 'S-15', value: 52, display: '52', highlight: true },
                ],
                bg: '#0F172A',
                surfaceBorder: '#334155',
                ink: '#F8FAFC',
                muted: '#94A3B8',
                primary: '#38BDF8',
                accent: '#10B981',
              }),
            ],
          },
          {
            bg: '#1E293B',
            borderColor: '#334155',
            radius: '10px',
            content: [
              p([txt('STATUS INFRASTRUKTUR', { bold: true, color: '#10B981', fontSize: '9.5pt' })]),
              bullets(
                [
                  '52 Story Points tuntas tanpa carry-over kritis.',
                  'Waktu muat API rata-rata turun ke 14 ms di p95.',
                  'Uji regresi otomatis mencakup 94% alur utama.',
                  'Zero downtime deployment selama 6 siklus beruntun.',
                ],
                '#E2E8F0'
              ),
            ],
          },
        ]),
      ],
      [
        eyebrow('STATUS DELIVERABLES', '#38BDF8'),
        h2('Daftar Modul & Kesiapan Produksi', { color: '#F8FAFC' }),
        dataTable(
          ['Modul Fitur', 'Status Uji', 'Cakupan', 'Target Rilis'],
          [
            ['Autentikasi Sesi & SSO', 'Lulus QA', '98% Otomatis', 'Minggu Ini'],
            ['Sinkronisasi Real-Time', 'Lulus Load Test', '10K Koneksi/detik', 'Minggu Ini'],
            ['Ekspor Laporan Terjadwal', 'Tahap Review', 'Uji Integrasi', 'Sprint 16'],
          ],
          { headerBg: '#0284C7', headerText: '#FFFFFF', cellText: '#E2E8F0' }
        ),
      ],
      [
        eyebrow('AGENDA SPRINT BERIKUTNYA', '#38BDF8'),
        h2('Tahapan Menuju Peluncuran Penuh', { color: '#F8FAFC' }),
        svgRoadmapTimeline({
          steps: [
            { phase: 'Fase 01', title: 'Canary Rollout', detail: '10% trafik pengguna awal' },
            { phase: 'Fase 02', title: 'Audit Telemetri', detail: 'Pantau error rate & memori' },
            { phase: 'Fase 03', title: 'General Release', detail: 'Aktif penuh seluruh workspace' },
          ],
          bg: '#111C33',
          cardBg: '#1E293B',
          border: '#334155',
          ink: '#F8FAFC',
          muted: '#94A3B8',
          accent: '#38BDF8',
        }),
      ],
    ],
  },

  /* -------------------------------------------------------------------------
   * 4. PROPOSAL KERJA (Swiss Crisp Royal Blue · Budget & ROI Area Curve)
   * ----------------------------------------------------------------------- */
  {
    id: 'kerja-proposal',
    name: 'Proposal Kerja',
    category: 'Kerja',
    tags: ['kerja', 'proposal', 'proyek', 'anggaran', 'klien', 'penawaran', 'timeline'],
    pageColor: '#F8FAFC',
    accentColor: '#1E40AF',
    decorTheme: 'swiss-minimal',
    aspectRatio: '16:9',
    transition: 'fade',
    slides: [
      [
        cardRow([
          {
            bg: '#FFFFFF',
            borderColor: '#CBD5E1',
            radius: '10px',
            content: [
              eyebrow('PROPOSAL PROYEK · DOKUMEN RESMI', '#1E40AF'),
              h1('Rencana Implementasi & Alokasi Anggaran', { color: '#0F172A', fontSize: '23pt' }),
              p([
                txt(
                  'Penawaran solusi terpadu mencakup ruang lingkup pekerjaan, jadwal serah terima, dan proyeksi nilai tambah.',
                  { color: '#475569', fontSize: '10.5pt' }
                ),
              ]),
              p([txt('Durasi: 12 Minggu · Tim Implementasi Khusus', { bold: true, color: '#1E40AF', fontSize: '9.5pt' })]),
            ],
          },
          {
            bg: '#F8FAFC',
            borderColor: '#CBD5E1',
            radius: '10px',
            content: [
              svgHeroArtwork({
                motif: 'swiss',
                bg: '#F8FAFC',
                primary: '#1E40AF',
                accent: '#0D9488',
                ink: '#0F172A',
                border: '#CBD5E1',
              }),
            ],
          },
        ]),
      ],
      [
        eyebrow('ESTIMASI DAMPAK & PENGEMBALIAN', '#1E40AF'),
        h2('Proyeksi Nilai Tambah 12 Bulan', { color: '#0F172A' }),
        cardRow([
          {
            bg: '#FFFFFF',
            borderColor: '#E2E8F0',
            radius: '10px',
            content: [
              svgAreaTrend({
                title: 'Indeks Penghematan Biaya Operasional',
                badge: 'BEP Bulan 5',
                points: [
                  { label: 'Bln 3', value: 25 },
                  { label: 'Bln 6', value: 58 },
                  { label: 'Bln 9', value: 84 },
                  { label: 'Bln 12', value: 115 },
                ],
                bg: '#FFFFFF',
                border: '#E2E8F0',
                ink: '#0F172A',
                muted: '#64748B',
                stroke: '#1E40AF',
                fillTint: 'rgba(30, 64, 175, 0.12)',
              }),
            ],
          },
          {
            bg: '#1E40AF',
            radius: '10px',
            content: [
              p([txt('MANFAAT LANGSUNG', { bold: true, color: '#93C5FD', fontSize: '9.5pt' })]),
              bullets(
                [
                  'Konsolidasi pelaporan manual menjadi satu alur terintegrasi.',
                  'Pengurangan potensi kesalahan input data hingga 80%.',
                  'Pelatihan pendampingan penuh untuk tim internal mitra.',
                ],
                '#FFFFFF'
              ),
            ],
          },
        ]),
      ],
      [
        eyebrow('RINCIAN INVESTASI PROYEK', '#1E40AF'),
        h2('Struktur Anggaran & Termin Pembayaran', { color: '#0F172A' }),
        dataTable(
          ['Komponen Pekerjaan', 'Durasi', 'Keluaran Utama', 'Proporsi Biaya'],
          [
            ['Fase 1: Penemuan & Arsitektur', 'Minggu 1–3', 'Dokumen Spesifikasi Final', '25%'],
            ['Fase 2: Pembangunan Sistem', 'Minggu 4–9', 'Platform Teruji (Staging)', '50%'],
            ['Fase 3: Pelatihan & Peluncuran', 'Minggu 10–12', 'Go-Live & Serah Terima', '25%'],
          ],
          { headerBg: '#1E40AF', headerText: '#FFFFFF' }
        ),
      ],
      [
        eyebrow('PERSETUJUAN & KICKOFF', '#1E40AF'),
        h2('Jadwal Mulai & Penandatanganan Kontrak', { color: '#0F172A' }),
        svgRoadmapTimeline({
          steps: [
            { phase: 'Minggu 01', title: 'Persetujuan Lingkup', detail: 'Konfirmasi ruang lingkup & PIC' },
            { phase: 'Minggu 02', title: 'Rapat Kickoff', detail: 'Akses lingkungan & jadwal sprint' },
            { phase: 'Minggu 04', title: 'Demo Tahap Awal', detail: 'Ulasan progres bersama pimpinan' },
          ],
          bg: '#FFFFFF',
          cardBg: '#F8FAFC',
          border: '#CBD5E1',
          ink: '#0F172A',
          muted: '#64748B',
          accent: '#1E40AF',
        }),
      ],
    ],
  },

  /* -------------------------------------------------------------------------
   * 5. MATERI KULIAH (Warm Editorial Terracotta & Cream · Quadrant Diagram)
   * ----------------------------------------------------------------------- */
  {
    id: 'pendidikan-kuliah',
    name: 'Materi Kuliah',
    category: 'Pendidikan',
    tags: ['pendidikan', 'kuliah', 'silabus', 'mahasiswa', 'dosen', 'edukasi'],
    pageColor: '#FAF8F5',
    accentColor: '#9A3412',
    decorTheme: 'editorial-arch',
    aspectRatio: '16:9',
    transition: 'fade',
    slides: [
      [
        cardRow([
          {
            bg: '#7C2D12',
            radius: '12px',
            content: [
              eyebrow('MODUL PERKULIAHAN · PERTEMUAN 04', '#FED7AA'),
              h1('Pengantar Sistem & Analisis Komparatif', { color: '#FFFBF5', fontSize: '23pt' }),
              p([
                txt(
                  'Membahas evolusi kerangka teoretis, perbandingan model konseptual, serta relevansi penerapan di era modern.',
                  { color: '#FFEDD5', fontSize: '10.5pt' }
                ),
              ]),
              p([txt('Program Sarjana · Bahan Ajar Resmi', { bold: true, color: '#FFFFFF', fontSize: '9.5pt' })]),
            ],
          },
          {
            bg: '#FAF8F5',
            borderColor: '#E7E0D3',
            radius: '12px',
            content: [
              svgHeroArtwork({
                motif: 'editorial',
                bg: '#FAF8F5',
                primary: '#9A3412',
                accent: '#D97706',
                ink: '#1C1917',
                border: '#E7E0D3',
              }),
            ],
          },
        ]),
      ],
      [
        eyebrow('PETA KONSEP MATERI', '#9A3412'),
        h2('Perbandingan Pendekatan Teoretis', { color: '#1C1917' }),
        cardRow([
          {
            bg: '#FFFFFF',
            borderColor: '#E7E0D3',
            radius: '10px',
            content: [
              p([txt('Pokok Bahasan Inti', { bold: true, color: '#9A3412', fontSize: '12pt' })]),
              bullets([
                'Memahami perbedaan mendasar model klasik vs adaptif modern.',
                'Mengukur trade-off kompleksitas struktur terhadap ketahanan sistem.',
                'Menarik sintesis untuk perancangan studi kasus mahasiswa.',
              ]),
            ],
          },
          {
            bg: '#F5EFE6',
            borderColor: '#E7E0D3',
            radius: '10px',
            content: [
              svgMatrixQuad({
                title: 'Kuadran Klasifikasi Model',
                quads: [
                  { tag: 'Kuadran I', label: 'Struktur Klasik' },
                  { tag: 'Fokus Utama', label: 'Adaptif Terpadu', active: true },
                  { tag: 'Kuadran III', label: 'Ad-Hoc Lokal' },
                  { tag: 'Kuadran IV', label: 'Hibrida Transisi' },
                ],
                bg: '#FFFFFF',
                cardBg: '#FAF8F5',
                border: '#E5DACB',
                ink: '#1C1917',
                muted: '#78716C',
                accent: '#9A3412',
                accentSoft: '#FFF7ED',
              }),
            ],
          },
        ]),
      ],
      [
        eyebrow('SILABUS & RUBRIK', '#9A3412'),
        h2('Struktur Pertemuan & Penilaian Diskusi', { color: '#1C1917' }),
        dataTable(
          ['Sesi', 'Fokus Materi', 'Bahan Bacaan', 'Bobot Nilai'],
          [
            ['Minggu 1–4', 'Fondasi Konseptual & Sejarah', 'Bab 1–3 Buku Referensi', '20%'],
            ['Minggu 5–8', 'Analisis Kasus Terstruktur', 'Artikel Jurnal Terpilih', '35%'],
            ['Minggu 9–14', 'Proyek Penelitian Mandiri', 'Laporan & Presentasi Kelas', '45%'],
          ],
          { headerBg: '#9A3412', headerText: '#FFFFFF' }
        ),
      ],
      [
        eyebrow('PERTANYAAN PEMANTIK DISKUSI', '#9A3412'),
        h2('Agenda Seminar & Tugas Refleksi', { color: '#1C1917' }),
        cardRow([
          {
            bg: '#FFFFFF',
            borderColor: '#E5DACB',
            radius: '10px',
            content: [
              p([txt('TUGAS INDIVIDU', { bold: true, color: '#9A3412', fontSize: '9.5pt' })]),
              p([txt('Susun ringkasan kritis 500 kata membandingkan dua model studi kasus pertemuan ini.')]),
            ],
          },
          {
            bg: '#7C2D12',
            radius: '10px',
            content: [
              p([txt('BATAS PENGUMPULAN', { bold: true, color: '#FED7AA', fontSize: '9.5pt' })]),
              p([txt('Jumat pukul 17.00 WIB melalui portal perkuliahan resmi.', { bold: true, color: '#FFFFFF' })]),
            ],
          },
        ]),
      ],
    ],
  },

  /* -------------------------------------------------------------------------
   * 6. SKRIPSI & RISET (Emerald Academic Defense · Charts + Method Rings)
   * ----------------------------------------------------------------------- */
  {
    id: 'pendidikan-skripsi',
    name: 'Skripsi & Riset',
    category: 'Pendidikan',
    tags: ['pendidikan', 'skripsi', 'tesis', 'sidang', 'penelitian', 'data', 'hijau'],
    pageColor: '#FFFFFF',
    accentColor: '#065F46',
    decorTheme: 'emerald-scholar',
    aspectRatio: '16:9',
    transition: 'slide',
    slides: [
      [
        cardRow([
          {
            bg: '#064E3B',
            radius: '12px',
            content: [
              eyebrow('SIDANG TUGAS AKHIR · PENELITIAN EMPIRIS', '#6EE7B7'),
              h1('Metodologi, Pengujian Data & Simpulan Riset', { color: '#FFFFFF', fontSize: '23pt' }),
              p([
                txt(
                  'Paparan komprehensif rumusan masalah, instrumen statistik, serta validasi hipotesis penelitian.',
                  { color: '#D1FAE5', fontSize: '10.5pt' }
                ),
              ]),
              p([txt('Kandidat Peneliti · Pembimbing I & II · 2026', { bold: true, color: '#FFFFFF', fontSize: '9.5pt' })]),
            ],
          },
          {
            bg: '#ECFDF5',
            borderColor: '#A7F3D0',
            radius: '12px',
            content: [
              svgMetricRings({
                title: 'Kualitas Instrumen & Sampel',
                items: [
                  { label: 'Reliabilitas', sub: 'Cronbach Alpha', pct: 89, display: '0,89', color: '#065F46' },
                  { label: 'Respons', sub: '240 Responden', pct: 95, display: '95%', color: '#059669' },
                  { label: 'R-Square', sub: 'Daya Jelajah', pct: 74, display: '74%', color: '#0D9488' },
                ],
                bg: '#ECFDF5',
                border: '#A7F3D0',
                ink: '#064E3B',
                muted: '#047857',
                track: '#D1FAE5',
              }),
            ],
          },
        ]),
      ],
      [
        eyebrow('BAB IV · HASIL ANALISIS STATISTIK', '#065F46'),
        h2('Distribusi Skor & Perbandingan Kelompok Uji', { color: '#0F172A' }),
        cardRow([
          {
            bg: '#F8FAFC',
            borderColor: '#D1FAE5',
            radius: '10px',
            content: [
              svgBarChart({
                title: 'Rata-Rata Skor Variabel (Skala 1–5)',
                subtitle: 'Kelompok perlakuan mencatat peningkatan signifikan',
                bars: [
                  { label: 'Kontrol', value: 3.1, display: '3,10' },
                  { label: 'Baseline', value: 3.5, display: '3,52' },
                  { label: 'Tahap 1', value: 4.1, display: '4,14' },
                  { label: 'Tahap 2', value: 4.6, display: '4,62', highlight: true },
                ],
                bg: '#FFFFFF',
                surfaceBorder: '#D1FAE5',
                ink: '#0F172A',
                muted: '#64748B',
                primary: '#6EE7B7',
                accent: '#065F46',
              }),
            ],
          },
          {
            bg: '#FFFFFF',
            borderColor: '#E2E8F0',
            radius: '10px',
            content: [
              p([txt('Interpretasi Statistik', { bold: true, color: '#065F46', fontSize: '12pt' })]),
              bullets([
                'Nilai signifikansi p < 0,001 menunjukkan pengaruh nyata antar variabel.',
                'Seluruh asumsi klasik normalitas dan multikolinearitas terpenuhi.',
                'Temuan konsisten dengan penelitian pembanding 3 tahun terakhir.',
              ]),
            ],
          },
        ]),
      ],
      [
        eyebrow('RINGKASAN PENGUJIAN HIPOTESIS', '#065F46'),
        h2('Matriks Keputusan Uji Empiris', { color: '#0F172A' }),
        dataTable(
          ['Hipotesis', 'Koefisien Jalur (β)', 'Nilai-t / p-value', 'Keputusan'],
          [
            ['H1: X1 -> Kualitas Proses', '+0,48', 't = 5,42 (p < 0,001)', 'Diterima'],
            ['H2: X2 -> Efektivitas Hasil', '+0,36', 't = 4,18 (p < 0,001)', 'Diterima'],
            ['H3: Mediasi Terintegrasi', '+0,29', 't = 3,65 (p = 0,002)', 'Diterima'],
          ],
          { headerBg: '#065F46', headerText: '#FFFFFF' }
        ),
      ],
      [
        eyebrow('BAB V · SIMPULAN & SARAN', '#065F46'),
        h2('Kontribusi Teoretis & Implikasi Praktis', { color: '#0F172A' }),
        cardRow([
          {
            bg: '#ECFDF5',
            borderColor: '#10B981',
            radius: '10px',
            content: [
              p([txt('KONTRIBUSI KEILMUAN', { bold: true, color: '#065F46', fontSize: '9.5pt' })]),
              p([txt('Memvalidasi model integrasi variabel baru pada konteks populasi lokal dengan instrumen teruji.')]),
            ],
          },
          {
            bg: '#064E3B',
            radius: '10px',
            content: [
              p([txt('TERIMA KASIH DEWAN PENGUJI', { bold: true, color: '#6EE7B7', fontSize: '9.5pt' })]),
              p([txt('Naskah lengkap, dataset lampiran, dan kode uji statistik siap ditinjau.', { bold: true, color: '#FFFFFF' })]),
            ],
          },
        ]),
      ],
    ],
  },

  /* -------------------------------------------------------------------------
   * 7. PELATIHAN (Sage Workshop · Modular Curriculum + Interactive Flow)
   * ----------------------------------------------------------------------- */
  {
    id: 'pendidikan-pelatihan',
    name: 'Pelatihan',
    category: 'Pendidikan',
    tags: ['pendidikan', 'pelatihan', 'workshop', 'training', 'modul', 'kompetensi'],
    pageColor: '#F4F7F4',
    accentColor: '#14532D',
    decorTheme: 'botanical-sage',
    aspectRatio: '16:9',
    transition: 'fade',
    slides: [
      [
        cardRow([
          {
            bg: '#14532D',
            radius: '12px',
            content: [
              eyebrow('LOKAKARYA TERAPAN · PROGRAM KOMPETENSI', '#BEF264'),
              h1('Kurikulum Praktis & Simulasi Kasus Nyata', { color: '#FFFFFF', fontSize: '23pt' }),
              p([
                txt(
                  'Dirancang untuk membangun keterampilan langsung yang dapat diterapkan tim di lingkungan kerja sehari-hari.',
                  { color: '#DCFCE7', fontSize: '10.5pt' }
                ),
              ]),
              p([txt('Fasilitator Pelatihan · Sesi Intensif 1 Hari', { bold: true, color: '#FFFFFF', fontSize: '9.5pt' })]),
            ],
          },
          {
            bg: '#FFFFFF',
            borderColor: '#CFE3CF',
            radius: '12px',
            content: [
              svgHeroArtwork({
                motif: 'modular',
                bg: '#FFFFFF',
                primary: '#14532D',
                accent: '#65A30D',
                ink: '#0F172A',
                border: '#CFE3CF',
              }),
            ],
          },
        ]),
      ],
      [
        eyebrow('ALUR PENGUASAAN MATERI', '#14532D'),
        h2('Tiga Tahap Metode Pembelajaran Aktif', { color: '#0F172A' }),
        svgRoadmapTimeline({
          steps: [
            { phase: 'Sesi 01', title: 'Kerangka Dasar', detail: 'Pemahaman prinsip inti 25%' },
            { phase: 'Sesi 02', title: 'Simulasi Praktik', detail: 'Studi kasus langsung 50%' },
            { phase: 'Sesi 03', title: 'Umpan Balik Ahli', detail: 'Evaluasi proyek mandiri 25%' },
          ],
          bg: '#FFFFFF',
          cardBg: '#F4F7F4',
          border: '#CFE3CF',
          ink: '#0F172A',
          muted: '#475569',
          accent: '#14532D',
        }),
        pillBadge('Setiap peserta menyelesaikan 1 proyek kerja mini sebelum penutupan sesi', {
          shape: 'outline-pill',
          bgColor: '#ECFDF5',
          borderColor: '#14532D',
          textColor: '#14532D',
          fontSize: '9.5pt',
        }),
      ],
      [
        eyebrow('RUNDOWN KEGIATAN', '#14532D'),
        h2('Jadwal Sesi & Capaian Keterampilan', { color: '#0F172A' }),
        dataTable(
          ['Waktu', 'Aktivitas Utama', 'Metode', 'Hasil Peserta'],
          [
            ['09.00 – 10.30', 'Pemetaan Masalah Kerja', 'Diskusi Terarah', 'Daftar Prioritas'],
            ['10.45 – 12.15', 'Lokakarya & Studi Kasus', 'Simulasi Kelompok', 'Draf Solusi'],
            ['13.30 – 15.00', 'Presentasi & Coaching', 'Review Langsung', 'Rencana Aksi'],
          ],
          { headerBg: '#14532D', headerText: '#FFFFFF' }
        ),
      ],
      [
        eyebrow('RENCANA TINDAK LANJUT', '#14532D'),
        h2('Komitmen Penerapan 30 Hari', { color: '#0F172A' }),
        cardRow([
          {
            bg: '#FFFFFF',
            borderColor: '#CFE3CF',
            radius: '10px',
            content: [
              p([txt('CHECKLIST PASCA PELATIHAN', { bold: true, color: '#14532D', fontSize: '9.5pt' })]),
              bullets([
                'Pilih satu proses kerja utama untuk dioptimalkan minggu ini.',
                'Terapkan template kerja yang telah dipraktikkan bersama.',
                'Jadwalkan sesi evaluasi ringan setelah 14 hari.',
              ]),
            ],
          },
          {
            bg: '#14532D',
            radius: '10px',
            content: [
              p([txt('AKSES MATERI', { bold: true, color: '#BEF264', fontSize: '9.5pt' })]),
              p([txt('Seluruh buku kerja, contoh studi kasus, dan rekaman panduan tersedia di repositori kelas.', { bold: true, color: '#FFFFFF' })]),
            ],
          },
        ]),
      ],
    ],
  },

  /* -------------------------------------------------------------------------
   * 8. BISNIS & STARTUP (Obsidian & Gold Venture Pitch · Traction Curves)
   * ----------------------------------------------------------------------- */
  {
    id: 'bisnis-pitch',
    name: 'Bisnis & Startup',
    category: 'Bisnis',
    tags: ['bisnis', 'startup', 'pitch', 'investor', 'pendanaan', 'traksi', 'emas'],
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
            borderColor: '#334155',
            radius: '12px',
            content: [
              eyebrow('INVESTOR DECK · SERI PERTUMBUHAN', '#F59E0B'),
              h1('Skala Pasar, Traksi & Strategi Ekspansi', { color: '#F8FAFC', fontSize: '23pt' }),
              p([
                txt(
                  'Membangun platform infrastruktur kerja modern dengan pertumbuhan pendapatan berulang yang sehat dan efisien.',
                  { color: '#CBD5E1', fontSize: '10.5pt' }
                ),
              ]),
              p([txt('Tahun Operasional 2026 · Jakarta', { bold: true, color: '#F59E0B', fontSize: '9.5pt' })]),
            ],
          },
          {
            bg: '#0B1324',
            borderColor: '#334155',
            radius: '12px',
            content: [
              svgAreaTrend({
                title: 'Pertumbuhan ARR Tahunan (Indeks)',
                badge: '3,2x YoY',
                points: [
                  { label: 'Q1', value: 18 },
                  { label: 'Q2', value: 31 },
                  { label: 'Q3', value: 47 },
                  { label: 'Q4', value: 68 },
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
        h2('Kinerja Akuisisi & Retensi Pelanggan', { color: '#F8FAFC' }),
        cardRow([
          {
            bg: '#1E293B',
            borderColor: '#334155',
            radius: '10px',
            content: [
              svgBarChart({
                title: 'Pendapatan Berulang Bulanan (Indeks)',
                subtitle: 'Pertumbuhan organik tanpa pembakaran subsidi berlebih',
                bars: [
                  { label: 'Q1', value: 24, display: '2,4M' },
                  { label: 'Q2', value: 38, display: '3,8M' },
                  { label: 'Q3', value: 55, display: '5,5M' },
                  { label: 'Q4', value: 78, display: '7,8M', highlight: true },
                ],
                bg: '#0F172A',
                surfaceBorder: '#334155',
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
            radius: '10px',
            content: [
              p([txt('METRIK KESEHATAN BISNIS', { bold: true, color: '#F59E0B', fontSize: '9.5pt' })]),
              bullets(
                [
                  'Net Dollar Retention (NDR): 128% tahunan.',
                  'Rasio LTV terhadap CAC: 4,6x dalam 18 bulan.',
                  'Margin Kotor Software: 81% stabil.',
                  'Payback Period Akuisisi: 5,2 bulan.',
                ],
                '#F8FAFC'
              ),
            ],
          },
        ]),
      ],
      [
        eyebrow('POSISI KOMPETITIF', '#F59E0B'),
        h2('Keunggulan Produk di Segmen Enterprise', { color: '#F8FAFC' }),
        dataTable(
          ['Kapabilitas', 'Platform Kami', 'Solusi Lama', 'Dampak Pelanggan'],
          [
            ['Waktu Onboarding', '< 48 Jam', '4–8 Minggu', 'Adopsi Tim Lebih Cepat'],
            ['Keamanan & Audit', 'ISO & Kontrol Akses', 'Konfigurasi Manual', 'Kepatuhan Terjamin'],
            ['Total Biaya Kepemilikan', 'Transparan Per Kursi', 'Biaya Lisensi Bertingkat', 'Hemat hingga 35%'],
          ],
          { headerBg: '#D97706', headerText: '#0F172A', cellText: '#E2E8F0' }
        ),
      ],
      [
        eyebrow('ALOKASI PENDANAAN & TARGET', '#F59E0B'),
        h2('Peta Jalan Ekspansi 18 Bulan', { color: '#F8FAFC' }),
        svgRoadmapTimeline({
          steps: [
            { phase: '45% Produk', title: 'Otomasi & AI Core', detail: 'Perluasan kapabilitas integrasi' },
            { phase: '35% GTM', title: 'Ekspansi Enterprise', detail: 'Tim akun strategis regional' },
            { phase: '20% Ops', title: 'Sertifikasi & SLA', detail: 'Infrastruktur ketersediaan tinggi' },
          ],
          bg: '#0B1324',
          cardBg: '#1E293B',
          border: '#334155',
          ink: '#F8FAFC',
          muted: '#94A3B8',
          accent: '#F59E0B',
        }),
      ],
    ],
  },

  /* -------------------------------------------------------------------------
   * 9. LAPORAN DIREKSI (Warm Ivory & Charcoal Executive · Bar + Rings)
   * ----------------------------------------------------------------------- */
  {
    id: 'bisnis-direksi',
    name: 'Laporan Direksi',
    category: 'Bisnis',
    tags: ['bisnis', 'direksi', 'board', 'keuangan', 'korporasi', 'tata kelola'],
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
            radius: '12px',
            content: [
              eyebrow('RAPAT DIREKSI & DEWAN KOMISARIS', '#B45309'),
              h1('Ringkasan Keuangan & Tata Kelola Korporasi', { color: '#1E293B', fontSize: '23pt' }),
              p([
                txt(
                  'Laporan pertanggungjawaban pencapaian target pendapatan, profitabilitas segmen, serta keputusan alokasi modal.',
                  { color: '#475569', fontSize: '10.5pt' }
                ),
              ]),
              p([txt('Dokumen Rahasia Terbatas · Kuartal IV 2026', { bold: true, color: '#B45309', fontSize: '9.5pt' })]),
            ],
          },
          {
            bg: '#1E293B',
            radius: '12px',
            content: [
              p([txt('SOROTAN EKSEKUTIF', { bold: true, color: '#FBBF24', fontSize: '9.5pt' })]),
              h2('Rp 148,5 Miliar', { color: '#FFFFFF', fontSize: '24pt' }),
              p([txt('Total Pendapatan Konsolidasi (+16,4% vs Target RKA)', { color: '#E2E8F0', fontSize: '10.5pt' })]),
              bullets(
                [
                  'Margin EBITDA tercatat di level 24,5%',
                  'Arus kas bebas tetap positif di semua lini bisnis',
                  'Rasio utang terjaga di bawah batas konservatif',
                ],
                '#CBD5E1'
              ),
            ],
          },
        ]),
      ],
      [
        eyebrow('KINERJA KEUANGAN', '#B45309'),
        h2('Realisasi Laba & Rasio Kesehatan Kas', { color: '#1E293B' }),
        cardRow([
          {
            bg: '#FFFFFF',
            borderColor: '#E5DACB',
            radius: '10px',
            content: [
              svgBarChart({
                title: 'Pendapatan per Lini Usaha (Miliar Rp)',
                subtitle: 'Segmen B2B Enterprise menjadi kontributor pertumbuhan utama',
                bars: [
                  { label: 'Ritel', value: 34, display: '34,0M' },
                  { label: 'B2B', value: 64, display: '64,5M', highlight: true },
                  { label: 'Layanan', value: 32, display: '32,0M' },
                  { label: 'Kemitraan', value: 18, display: '18,0M' },
                ],
                bg: '#FFFDF7',
                surfaceBorder: '#E5DACB',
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
            radius: '10px',
            content: [
              svgMetricRings({
                title: 'Rasio Kunci Keuangan (%)',
                items: [
                  { label: 'EBITDA', sub: 'Target 22%', pct: 82, display: '24,5%', color: '#B45309' },
                  { label: 'Realisasi', sub: 'Anggaran Capex', pct: 91, display: '91%', color: '#1E293B' },
                ],
                bg: '#FFFDF7',
                border: '#E5DACB',
                ink: '#1E293B',
                muted: '#64748B',
                track: '#E5DACB',
              }),
            ],
          },
        ]),
      ],
      [
        eyebrow('TINJAUAN SEGMEN & RISIKO', '#B45309'),
        h2('Perbandingan Realisasi Terhadap RKA', { color: '#1E293B' }),
        dataTable(
          ['Segmen Bisnis', 'Realisasi', 'Target RKA', 'Varian'],
          [
            ['Solusi Enterprise (B2B)', 'Rp 64,5 M', 'Rp 58,0 M', '+11,2%'],
            ['Layanan Berkelanjutan', 'Rp 32,0 M', 'Rp 30,5 M', '+4,9%'],
            ['Operasional Ritel', 'Rp 34,0 M', 'Rp 35,0 M', '-2,8%'],
          ],
          { headerBg: '#1E293B', headerText: '#FFFFFF' }
        ),
      ],
      [
        eyebrow('AGENDA KEPUTUSAN DIREKSI', '#B45309'),
        h2('Tiga Resolusi Prioritas Kuartal Berikutnya', { color: '#1E293B' }),
        cardRow([
          {
            bg: '#FFFFFF',
            borderColor: '#D97706',
            radius: '10px',
            content: [
              p([txt('01 · INVESTASI KAPASITAS', { bold: true, color: '#B45309', fontSize: '9pt' })]),
              p([txt('Persetujuan belanja modal otomasi gudang sentral sebesar Rp 12 Miliar.')]),
            ],
          },
          {
            bg: '#FFFFFF',
            borderColor: '#1E293B',
            radius: '10px',
            content: [
              p([txt('02 · EFISIENSI RANTAI PASOK', { bold: true, color: '#1E293B', fontSize: '9pt' })]),
              p([txt('Negosiasi ulang kontrak logistik lintas pulau guna menekan biaya kirim 8%.')]),
            ],
          },
          {
            bg: '#1E293B',
            radius: '10px',
            content: [
              p([txt('03 · TATA KELOLA', { bold: true, color: '#FBBF24', fontSize: '9pt' })]),
              p([txt('Audit kepatuhan sistem informasi selesai 100% sebelum akhir bulan kedua.', { color: '#FFFFFF' })]),
            ],
          },
        ]),
      ],
    ],
  },

  /* -------------------------------------------------------------------------
   * 10. KAJIAN KEBIJAKAN (Crimson Editorial Monograph · Quadrant + Trend)
   * ----------------------------------------------------------------------- */
  {
    id: 'editorial-monograf',
    name: 'Kajian Kebijakan',
    category: 'Editorial',
    tags: ['editorial', 'kebijakan', 'kajian', 'riset', 'publik', 'monograf', 'merah'],
    pageColor: '#FAF8F5',
    accentColor: '#7F1D1D',
    decorTheme: 'monograph-ivory',
    aspectRatio: '16:9',
    transition: 'fade',
    slides: [
      [
        cardRow([
          {
            bg: '#7F1D1D',
            radius: '12px',
            content: [
              eyebrow('BRIEF KEBIJAKAN PUBLIK · EDISI KHUSUS', '#FECACA'),
              h1('Kajian Regulasi & Strategi Implementasi', { color: '#FFFFFF', fontSize: '23pt' }),
              p([
                txt(
                  'Sintesis bukti empiris untuk perumusan langkah kebijakan yang terukur, akuntabel, dan berdampak luas.',
                  { color: '#FEE2E2', fontSize: '10.5pt' }
                ),
              ]),
              p([txt('Pusat Kajian Strategis · Ringkasan Eksekutif', { bold: true, color: '#FFFFFF', fontSize: '9.5pt' })]),
            ],
          },
          {
            bg: '#FFFFFF',
            borderColor: '#E5DEC9',
            radius: '12px',
            content: [
              svgMatrixQuad({
                title: 'Peta Opsi Intervensi Kebijakan',
                quads: [
                  { tag: 'Opsi A', label: 'Regulasi Bertahap' },
                  { tag: 'Direkomendasikan', label: 'Insentif + Standar', active: true },
                  { tag: 'Opsi C', label: 'Sukarela Industri' },
                  { tag: 'Opsi D', label: 'Status Quo' },
                ],
                bg: '#FFFFFF',
                cardBg: '#FAF8F5',
                border: '#E5DEC9',
                ink: '#1E293B',
                muted: '#64748B',
                accent: '#7F1D1D',
                accentSoft: '#FEF2F2',
              }),
            ],
          },
        ]),
      ],
      [
        eyebrow('ANALISIS DAMPAK', '#7F1D1D'),
        h2('Proyeksi Kepatuhan & Efek Sosial Ekonomi', { color: '#1E293B' }),
        cardRow([
          {
            bg: '#FFFFFF',
            borderColor: '#E5DEC9',
            radius: '10px',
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
                stroke: '#7F1D1D',
                fillTint: 'rgba(127, 29, 29, 0.1)',
              }),
            ],
          },
          {
            bg: '#FFFFFF',
            borderColor: '#E5DEC9',
            radius: '10px',
            content: [
              p([txt('Temuan Kunci Evaluasi', { bold: true, color: '#7F1D1D', fontSize: '12pt' })]),
              bullets([
                'Kombinasi insentif pajak & standar pelaporan jelas mendorong partisipasi UMKM.',
                'Periode transisi 12 bulan menekan risiko gangguan rantai distribusi lokal.',
                'Transparansi indikator publik memperkuat akuntabilitas instansi pelaksana.',
              ]),
            ],
          },
        ]),
      ],
      [
        eyebrow('PERBANDINGAN SKENARIO', '#7F1D1D'),
        h2('Evaluasi Biaya, Manfaat & Risiko Implementasi', { color: '#1E293B' }),
        dataTable(
          ['Skenario', 'Beban Administrasi', 'Kecepatan Dampak', 'Kelayakan'],
          [
            ['Status Quo', 'Rendah', 'Stagnan', 'Tidak Direkomendasikan'],
            ['Insentif + Standar Terukur', 'Moderat', 'Cepat & Berkelanjutan', 'Rekomendasi Utama'],
            ['Mandat Ketat Seketika', 'Tinggi', 'Rentan Resistensi', 'Cadangan'],
          ],
          { headerBg: '#7F1D1D', headerText: '#FFFFFF' }
        ),
      ],
      [
        eyebrow('PETA JALAN PENERAPAN', '#7F1D1D'),
        h2('Tahapan Konsultasi & Pengesahan Aturan', { color: '#1E293B' }),
        svgRoadmapTimeline({
          steps: [
            { phase: 'Tahap 01', title: 'Konsultasi Publik', detail: 'Masukan pemangku kepentingan' },
            { phase: 'Tahap 02', title: 'Uji Coba Wilayah', detail: '3 provinsi percontohan' },
            { phase: 'Tahap 03', title: 'Adopsi Nasional', detail: 'Monitoring evaluasi kuartalan' },
          ],
          bg: '#FFFFFF',
          cardBg: '#FAF8F5',
          border: '#E5DEC9',
          ink: '#1E293B',
          muted: '#64748B',
          accent: '#7F1D1D',
        }),
      ],
    ],
  },

  /* -------------------------------------------------------------------------
   * 11. MINIMALIS (Zurich Swiss Grid · Pure High-Contrast Monochrome + Cobalt)
   * ----------------------------------------------------------------------- */
  {
    id: 'editorial-minimal',
    name: 'Minimalis',
    category: 'Editorial',
    tags: ['editorial', 'minimalis', 'swiss', 'bersih', 'modern', 'hitam', 'putih'],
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
            radius: '10px',
            content: [
              eyebrow('EDISI STUDIO · 2026', '#60A5FA'),
              h1('Kejelasan Struktur & Komunikasi Modern', { color: '#FFFFFF', fontSize: '23pt' }),
              p([
                txt(
                  'Pendekatan minimalis berstandar Swiss grid yang mengutamakan keterbacaan, ruang bernapas, dan fokus gagasan.',
                  { color: '#D1D5DB', fontSize: '10.5pt' }
                ),
              ]),
              p([txt('Disusun untuk Presentasi Strategis & Kreatif', { bold: true, color: '#FFFFFF', fontSize: '9.5pt' })]),
            ],
          },
          {
            bg: '#F8FAFC',
            borderColor: '#E2E8F0',
            radius: '10px',
            content: [
              svgHeroArtwork({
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
        h2('Tiga Pilar Tata Letak Bersih', { color: '#111827' }),
        cardRow([
          {
            bg: '#FFFFFF',
            borderColor: '#E5E7EB',
            radius: '8px',
            content: [
              p([txt('Hirarki Tanpa Hiasan Berlebihan', { bold: true, color: '#111827', fontSize: '12pt' })]),
              bullets([
                'Satu gagasan utama per slide dengan kontras tipografi yang tegas.',
                'Data disajikan melalui visual grafik terstruktur, bukan paragraf panjang.',
                'Warna aksen tunggal berfungsi sebagai penunjuk arah perhatian.',
              ]),
            ],
          },
          {
            bg: '#F8FAFC',
            borderColor: '#E2E8F0',
            radius: '8px',
            content: [
              svgMetricRings({
                title: 'Rasio Efisiensi Keterbacaan',
                items: [
                  { label: 'Kejelasan', sub: 'Uji Audiens', pct: 96, display: '96%', color: '#111827' },
                  { label: 'Kecepatan', sub: 'Pindai Visual', pct: 91, display: '91%', color: '#2563EB' },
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
        eyebrow('02 · RINGKASAN EKSEKUSI', '#2563EB'),
        h2('Jadwal & Penanggung Jawab Utama', { color: '#111827' }),
        dataTable(
          ['Pilar Kerja', 'Fokus Aksi', 'Ukuran Sukses', 'Status'],
          [
            ['Desain Informasi', 'Penyederhanaan metrik kunci', '100% deck terstandar', 'Aktif'],
            ['Produksi Aset', 'Grafik vektor & tabel bersih', 'Siap tayang lintas layar', 'Selesai'],
            ['Review Final', 'Kalibrasi pesan inti', 'Persetujuan pemangku', 'Terjadwal'],
          ],
          { headerBg: '#111827', headerText: '#FFFFFF' }
        ),
      ],
      [
        eyebrow('03 · PENUTUP', '#2563EB'),
        h2('Terima Kasih & Diskusi Terbuka', { color: '#111827' }),
        cardRow([
          {
            bg: '#111827',
            radius: '10px',
            content: [
              p([txt('RINGKASAN AKHIR', { bold: true, color: '#60A5FA', fontSize: '9.5pt' })]),
              p([txt('Kesederhanaan bukan pengurangan makna, melainkan pemusatan perhatian pada hal yang paling menentukan.', { bold: true, color: '#FFFFFF', fontSize: '12pt' })]),
            ],
          },
          {
            bg: '#F8FAFC',
            borderColor: '#E2E8F0',
            radius: '10px',
            content: [
              p([txt('KONTAK & ARSIP', { bold: true, color: '#111827', fontSize: '9.5pt' })]),
              p([txt('halo@studio-cakrawala.id')]),
              p([txt('Materi lengkap siap dibagikan.', { color: '#64748B', fontSize: '10pt' })]),
            ],
          },
        ]),
      ],
    ],
  },
];
