import type { JSONContent } from '@tiptap/core';
import { getStoredGroqApiKey } from './groqAi';

export interface ExtractedSlideBody {
  slideNumber: number;
  topic: string;
  bodyItems: string[];
}

export interface SlideQaResult {
  answer: string;
  source: 'groq' | 'slide-local';
  citedSlides: number[];
}

const COVER_NOISE_PATTERNS = [
  /^(disusun oleh|oleh|penulis|penyusun|tanggal\s*(&\s*periode)?|periode|presented by|author|date)\s*:/i,
  /^slide\s*\d*\s*$/i,
  /^klik untuk menulis materi slide/i,
];

const STOPWORDS = new Set([
  'apa', 'apakah', 'bagaimana', 'gimana', 'kenapa', 'mengapa', 'kapan', 'siapa',
  'dimana', 'mana', 'berapa', 'seberapa', 'yang', 'dan', 'atau', 'untuk', 'dari',
  'pada', 'dalam', 'dengan', 'ke', 'di', 'ini', 'itu', 'adalah', 'bisa', 'dapat',
  'bisakah', 'dapatkah', 'tolong', 'jelaskan', 'maksud', 'maksudnya', 'tanya',
  'mau', 'izin', 'bertanya', 'tentang', 'mengenai', 'slide', 'slidenya', 'materi',
  'isi', 'isinya', 'what', 'why', 'how', 'when', 'where', 'who', 'which', 'the',
  'is', 'are', 'can', 'could', 'you', 'explain', 'about', 'in', 'of', 'to', 'a',
]);

function extractLeafText(node: JSONContent | undefined): string {
  if (!node) return '';
  if (typeof node.text === 'string') return node.text;
  if (!Array.isArray(node.content)) return '';
  return node.content.map((child) => extractLeafText(child)).join(' ').replace(/\s+/g, ' ').trim();
}

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

function decodeSvgTextLabels(src: string | undefined): string[] {
  if (!src || typeof src !== 'string') return [];
  const lower = src.toLowerCase();
  if (!lower.startsWith('data:image/svg+xml')) return [];
  try {
    let svgText = '';
    const commaIdx = src.indexOf(',');
    if (commaIdx === -1) return [];
    const header = lower.slice(0, commaIdx);
    const payload = src.slice(commaIdx + 1);
    if (header.includes(';base64')) {
      const bin = atob(payload);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i += 1) {
        bytes[i] = bin.charCodeAt(i);
      }
      svgText = new TextDecoder('utf-8').decode(bytes);
    } else {
      svgText = decodeURIComponent(payload);
    }

    const labels: string[] = [];
    const regex = /<text[^>]*>([\s\S]*?)<\/text>/gi;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(svgText)) !== null) {
      const cleaned = decodeXmlEntities(match[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim());
      if (cleaned && !/^(0[1-9]|1[0-4])$/.test(cleaned)) {
        labels.push(cleaned);
      }
    }
    if (labels.length === 0) return [];
    // Pair metric label + percentage/value cleanly when chart labels alternate with numbers.
    const merged: string[] = [];
    for (let i = 0; i < labels.length; i += 1) {
      const cur = labels[i];
      const next = labels[i + 1];
      if (next && /^[+\-Rp$\d.,% ]+(?:ms|p95|%|SKS|Uptime|jt|M|K)?$/i.test(next) && !/^\d/.test(cur)) {
        merged.push(`${cur}: ${next}`);
        i += 1;
      } else {
        merged.push(cur);
      }
    }
    return merged;
  } catch {
    return [];
  }
}

function isCoverMetadataLine(line: string, slideIndex: number): boolean {
  const trimmed = line.trim();
  if (!trimmed) return true;
  if (COVER_NOISE_PATTERNS.some((re) => re.test(trimmed))) return true;
  // On Slide 1 cover, short uppercase badge/org strings are decorative headers, not body substance.
  if (slideIndex === 0 && trimmed.length <= 42 && trimmed === trimmed.toUpperCase()) return true;
  return false;
}

function collectBodyItemsFromNodes(nodes: JSONContent[], slideIndex: number): {
  topic: string;
  bodyItems: string[];
} {
  const headings: string[] = [];
  const bodyItems: string[] = [];

  const pushBody = (text: string) => {
    const cleaned = text.replace(/\s+/g, ' ').trim();
    if (!cleaned || isCoverMetadataLine(cleaned, slideIndex)) return;
    if (!bodyItems.includes(cleaned)) {
      bodyItems.push(cleaned);
    }
  };

  const walk = (node: JSONContent | undefined) => {
    if (!node || !node.type) return;

    if (node.type === 'heading') {
      const txt = extractLeafText(node);
      if (txt && !isCoverMetadataLine(txt, slideIndex)) {
        headings.push(txt);
      }
      return;
    }

    if (node.type === 'bulletList' || node.type === 'orderedList') {
      const items = Array.isArray(node.content) ? node.content : [];
      for (const item of items) {
        const line = extractLeafText(item);
        if (line) pushBody(line);
      }
      return;
    }

    if (node.type === 'image') {
      const svgLabels = decodeSvgTextLabels(
        typeof node.attrs?.src === 'string' ? node.attrs.src : undefined
      );
      if (svgLabels.length > 0) {
        pushBody(svgLabels.join(' · '));
      } else {
        const alt = typeof node.attrs?.alt === 'string' ? node.attrs.alt.trim() : '';
        if (
          alt &&
          !/^(grafis utama|grafis visual slide|brain|atom|book|chart|target|rocket|shield|compass|layers|globe|mail)$/i.test(
            alt
          )
        ) {
          pushBody(alt);
        }
      }
      return;
    }

    if (node.type === 'table') {
      const rows = Array.isArray(node.content) ? node.content : [];
      for (const row of rows) {
        const cells = Array.isArray(row.content) ? row.content : [];
        const cellTexts: string[] = [];
        for (const cell of cells) {
          // Recurse inside table cells so SVG charts and nested bullets in card grids are extracted cleanly!
          const inner = Array.isArray(cell.content) ? cell.content : [];
          for (const child of inner) {
            if (child.type === 'image' || child.type === 'bulletList' || child.type === 'orderedList' || child.type === 'table') {
              walk(child);
            } else {
              const t = extractLeafText(child);
              if (t && !isCoverMetadataLine(t, slideIndex)) {
                cellTexts.push(t);
              }
            }
          }
        }
        const combinedRow = cellTexts.join(' — ').trim();
        if (combinedRow && !COVER_NOISE_PATTERNS.some((re) => re.test(combinedRow))) {
          pushBody(combinedRow);
        }
      }
      return;
    }

    if (node.type === 'paragraph' || node.type === 'blockquote' || node.type === 'callout') {
      const t = extractLeafText(node);
      if (t) {
        // On Slide 1 cover, treat long subtitle pill as topic rather than primary content when bullets/other slides exist.
        pushBody(t);
      }
      return;
    }

    if (Array.isArray(node.content)) {
      for (const child of node.content) {
        walk(child);
      }
    }
  };

  for (const node of nodes) {
    walk(node);
  }

  return {
    topic: headings.join(' · ') || `Slide ${slideIndex + 1}`,
    bodyItems,
  };
}

/** Extracts substantive slide body points (excluding cover titles & author metadata) across the deck. */
export function extractAllSlideBodies(slides: JSONContent[][]): ExtractedSlideBody[] {
  return slides.map((nodes, idx) => {
    const { topic, bodyItems } = collectBodyItemsFromNodes(nodes, idx);
    return {
      slideNumber: idx + 1,
      topic,
      bodyItems,
    };
  });
}

/**
 * Returns substantive points for the active slide; if the active slide is purely a cover/title slide,
 * falls back to summarizing the real body points from content slides so presenters never see only cover titles.
 */
export function getActiveSlideMaterialSummary(
  slides: JSONContent[][],
  currentSlideIdx: number
): { label: string; items: string[] } {
  const all = extractAllSlideBodies(slides);
  const current = all[currentSlideIdx];
  const isCoverOnly =
    currentSlideIdx === 0 &&
    (!current || current.bodyItems.length <= 1) &&
    all.some((s, i) => i > 0 && s.bodyItems.length > 0);

  if (!isCoverOnly && current && current.bodyItems.length > 0) {
    return {
      label: `Isi Materi Slide ${current.slideNumber}`,
      items: current.bodyItems.slice(0, 8),
    };
  }

  const contentHighlights: string[] = [];
  for (const s of all) {
    if (s.slideNumber === 1 && isCoverOnly) continue;
    for (const item of s.bodyItems) {
      contentHighlights.push(`[Slide ${s.slideNumber}] ${item}`);
      if (contentHighlights.length >= 8) break;
    }
    if (contentHighlights.length >= 8) break;
  }

  return {
    label: contentHighlights.length > 0 ? 'Ringkasan Isi Materi Presentasi' : `Isi Slide ${currentSlideIdx + 1}`,
    items:
      contentHighlights.length > 0
        ? contentHighlights
        : current?.bodyItems.length
        ? current.bodyItems
        : ['Slide ini belum memiliki isi teks materi.'],
  };
}

/** Detects whether a spoken utterance contains a question (Indonesian or English, with or without '?'). */
export function detectSpokenQuestion(rawUtterance: string): string | null {
  const trimmed = rawUtterance.replace(/\s+/g, ' ').trim();
  if (trimmed.length < 4) return null;

  const explicitQ = trimmed.includes('?');
  const startsInterrogative =
    /^(apa|apakah|bagaimana|gimana|kenapa|mengapa|kapan|siapa|dimana|di mana|berapa|seberapa|mana|bisakah|dapatkah|bolehkah|boleh tanya|mau tanya|izin bertanya|ingin bertanya|tolong jelaskan|coba jelaskan|what|why|how|when|where|who|which|could you|can you|would you|do you|does|is there|are there)\b/i.test(
      trimmed
    );
  const midInterrogative =
    /\b(apakah|bagaimana|gimana|kenapa|mengapa|berapa banyak|berapa besar|seberapa|maksudnya apa|perbedaannya apa|solusinya bagaimana|caranya gimana|apa saja|apa dampaknya|kenapa bisa|mengapa harus|izin tanya|mau tanya|ada pertanyaan|bisa dijelaskan|can you explain|how does|why is|what is|what are)\b/i.test(
      trimmed
    );

  if (!explicitQ && !startsInterrogative && !midInterrogative) {
    return null;
  }

  const normalized = trimmed.endsWith('?') ? trimmed : `${trimmed}?`;
  return normalized.charAt(0).toUpperCase() + normalized.slice(1);
}

function tokenizeKeywords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}%]+/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOPWORDS.has(w));
}

function synthesizeLocalSlideAnswer(
  question: string,
  allBodies: ExtractedSlideBody[],
  currentSlideIdx: number
): SlideQaResult {
  const qTokens = tokenizeKeywords(question);

  // Explicit slide number reference boost (e.g. "di slide 3" or "slide 2").
  const slideRefMatch = question.match(/slide\s*(\d+)/i);
  const requestedSlideNum = slideRefMatch ? Number(slideRefMatch[1]) : null;

  const candidates: Array<{
    slideNumber: number;
    topic: string;
    text: string;
    score: number;
  }> = [];

  for (const slide of allBodies) {
    for (const item of slide.bodyItems) {
      const lower = item.toLowerCase();
      const topicLower = slide.topic.toLowerCase();
      let score = 0;

      for (const tok of qTokens) {
        if (lower.includes(tok)) score += 3;
        else if (tok.length >= 5 && lower.includes(tok.slice(0, 5))) score += 1.5;
        if (topicLower.includes(tok)) score += 1.2;
      }

      if (requestedSlideNum && slide.slideNumber === requestedSlideNum) {
        score += 4;
      }
      if (slide.slideNumber === currentSlideIdx + 1) {
        score += 0.6;
      }
      // Prefer content slides (> 1) slightly over cover metadata when scoring tied items.
      if (slide.slideNumber > 1) {
        score += 0.35;
      }

      candidates.push({
        slideNumber: slide.slideNumber,
        topic: slide.topic,
        text: item,
        score,
      });
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  const positiveMatches = candidates.filter((c) => c.score >= 1.5);
  const chosen = (positiveMatches.length > 0 ? positiveMatches : candidates.filter((c) => c.slideNumber > 1 || candidates.length <= 2)).slice(0, 3);

  if (chosen.length === 0) {
    return {
      answer:
        'Materi isi slide saat ini belum memuat poin data untuk pertanyaan tersebut. Silakan tambahkan poin materi pada slide atau lanjutkan ke slide isi berikutnya.',
      source: 'slide-local',
      citedSlides: [],
    };
  }

  const citedSlides = Array.from(new Set(chosen.map((c) => c.slideNumber)));
  const slideLabel = citedSlides.map((n) => `Slide ${n}`).join(', ');
  const summaryLines = chosen.map((c) => c.text).join('; ');

  const answer =
    positiveMatches.length > 0
      ? `Berdasarkan materi pada ${slideLabel}: ${summaryLines}.`
      : `Merujuk pada inti materi presentasi (${slideLabel}): ${summaryLines}.`;

  return {
    answer,
    source: 'slide-local',
    citedSlides,
  };
}

/**
 * Generates an automatic presenter-ready answer to a detected question, grounded strictly
 * in the real body contents (isi slide) of the deck via Groq LLM when configured or
 * deterministic multi-slide body retrieval otherwise.
 */
export async function generateSlideQaAnswer(opts: {
  question: string;
  slides: JSONContent[][];
  currentSlideIdx: number;
  recentTranscript?: string[];
}): Promise<SlideQaResult> {
  const allBodies = extractAllSlideBodies(opts.slides);
  const apiKey = getStoredGroqApiKey();

  if (!apiKey) {
    return synthesizeLocalSlideAnswer(opts.question, allBodies, opts.currentSlideIdx);
  }

  const contentBlocks = allBodies
    .filter((s) => s.bodyItems.length > 0)
    .map(
      (s) =>
        `Slide ${s.slideNumber}${s.slideNumber === opts.currentSlideIdx + 1 ? ' (SEDANG DITAMPILKAN)' : ''}:\n${s.bodyItems
          .map((item) => `- ${item}`)
          .join('\n')}`
    )
    .join('\n\n');

  const spokenContext = (opts.recentTranscript || []).slice(-6).join(' | ');

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'llama-3.1-8b-instant',
        temperature: 0.2,
        max_tokens: 320,
        messages: [
          {
            role: 'system',
            content: [
              'Anda asisten presenter profesional.',
              'Jawab pertanyaan audiens secara langsung, padat, akurat, dan natural dalam Bahasa Indonesia (maksimal 2-4 kalimat agar mudah dibacakan langsung saat presentasi).',
              'PENTING: Dasarkan jawaban pada ISI MATERI SLIDE di bawah (poin, data, angka grafik, dan tabel), BUKAN sekadar mengulang judul cover.',
              'Sebutkan nomor slide sumber jika relevan (misal: "Pada Slide 2...").',
            ].join(' '),
          },
          {
            role: 'user',
            content: [
              `ISI MATERI PRESENTASI:\n${contentBlocks || '(Belum ada konten teks slide)'}`,
              spokenContext ? `\nKONTEKS UCAPAN TERAKHIR:\n${spokenContext}` : '',
              `\nPERTANYAAN:\n${opts.question}`,
            ]
              .filter(Boolean)
              .join('\n'),
          },
        ],
      }),
    });

    if (!response.ok) {
      return synthesizeLocalSlideAnswer(opts.question, allBodies, opts.currentSlideIdx);
    }

    const data = await response.json();
    const rawAnswer = data?.choices?.[0]?.message?.content;
    if (typeof rawAnswer === 'string' && rawAnswer.trim()) {
      const mentioned = Array.from(rawAnswer.matchAll(/Slide\s*(\d+)/gi)).map((m) => Number(m[1]));
      return {
        answer: rawAnswer.trim(),
        source: 'groq',
        citedSlides: Array.from(new Set(mentioned)),
      };
    }
  } catch {
    // Gracefully fall back to local slide-content synthesizer on transient network errors.
  }

  return synthesizeLocalSlideAnswer(opts.question, allBodies, opts.currentSlideIdx);
}
