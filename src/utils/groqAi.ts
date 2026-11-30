import type { JSONContent } from '@tiptap/core';
import type { DocumentTemplate } from '../types/document';

const GROQ_KEY_STORAGE = 'cakrawala_groq_api_key_v1';

export const GROQ_MODEL_OPTIONS = [
  { id: 'llama-3.3-70b-versatile', label: 'Llama 3.3 70B Versatile (Recommended)' },
  { id: 'llama-3.1-8b-instant', label: 'Llama 3.1 8B Instant (Ultra-Fast)' },
] as const;

export function getStoredGroqApiKey(): string {
  try {
    const local = localStorage.getItem(GROQ_KEY_STORAGE);
    if (local && local.trim()) return local.trim();
  } catch {
    // ignore storage errors
  }
  const envKey = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_GROQ_API_KEY;
  return envKey ? envKey.trim() : '';
}

export function setStoredGroqApiKey(key: string): void {
  try {
    const cleaned = key.trim();
    if (cleaned) {
      localStorage.setItem(GROQ_KEY_STORAGE, cleaned);
    } else {
      localStorage.removeItem(GROQ_KEY_STORAGE);
    }
  } catch {
    // ignore storage quota errors
  }
}

interface AiBlock {
  type: 'heading' | 'paragraph' | 'bulletList' | 'orderedList' | 'hr' | 'table' | 'pageBreak';
  level?: number;
  align?: 'left' | 'center' | 'right';
  text?: string;
  items?: string[];
  rows?: string[][];
}

interface AiDocumentPayload {
  title?: string;
  blocks?: AiBlock[];
}

/** Parse lightweight inline **bold** syntax into TipTap text runs. */
function parseInlineRuns(text: string): JSONContent[] {
  const cleaned = String(text || '').trim();
  if (!cleaned) return [];
  const runs: JSONContent[] = [];
  const regex = /\*\*([^*]+)\*\*/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(cleaned)) !== null) {
    if (match.index > lastIdx) {
      runs.push({ type: 'text', text: cleaned.slice(lastIdx, match.index) });
    }
    runs.push({
      type: 'text',
      marks: [{ type: 'bold' }],
      text: match[1],
    });
    lastIdx = match.index + match[0].length;
  }
  if (lastIdx < cleaned.length) {
    runs.push({ type: 'text', text: cleaned.slice(lastIdx) });
  }
  return runs.length > 0 ? runs : [{ type: 'text', text: cleaned }];
}

function blueprintToTipTapDoc(blocks: AiBlock[], atsMode: boolean): JSONContent {
  const content: JSONContent[] = [];

  for (const blk of blocks) {
    if (!blk || !blk.type) continue;

    if (blk.type === 'pageBreak') {
      content.push({ type: 'pageBreak' });
      continue;
    }

    if (blk.type === 'hr') {
      content.push({ type: 'horizontalRule' });
      continue;
    }

    if (blk.type === 'heading' && blk.text) {
      const level = Math.min(4, Math.max(1, Number(blk.level || 2))) as 1 | 2 | 3 | 4;
      content.push({
        type: 'heading',
        attrs: {
          level,
          ...(blk.align ? { textAlign: blk.align } : {}),
        },
        content: [{ type: 'text', text: String(blk.text).trim() }],
      });
      continue;
    }

    if (blk.type === 'paragraph') {
      const runs = parseInlineRuns(blk.text || '');
      if (runs.length > 0) {
        content.push({
          type: 'paragraph',
          attrs: blk.align ? { textAlign: blk.align } : undefined,
          content: runs,
        });
      }
      continue;
    }

    if ((blk.type === 'bulletList' || blk.type === 'orderedList') && Array.isArray(blk.items)) {
      const listItems: JSONContent[] = blk.items
        .filter((it) => typeof it === 'string' && it.trim().length > 0)
        .map((it) => ({
          type: 'listItem',
          content: [{ type: 'paragraph', content: parseInlineRuns(it) }],
        }));
      if (listItems.length > 0) {
        content.push({ type: blk.type, content: listItems });
      }
      continue;
    }

    if (blk.type === 'table' && !atsMode && Array.isArray(blk.rows) && blk.rows.length > 0) {
      const rowsJson: JSONContent[] = blk.rows
        .filter((r) => Array.isArray(r) && r.length > 0)
        .map((row, rowIdx) => ({
          type: 'tableRow',
          content: row.map((cellText) => ({
            type: rowIdx === 0 ? 'tableHeader' : 'tableCell',
            attrs: rowIdx === 0 ? { backgroundColor: '#F3F4F6' } : undefined,
            content: [{ type: 'paragraph', content: parseInlineRuns(String(cellText || '')) }],
          })),
        }));
      if (rowsJson.length > 0) {
        content.push({ type: 'table', content: rowsJson });
      }
    }
  }

  return {
    type: 'doc',
    content: content.length > 0 ? content : [{ type: 'paragraph' }],
  };
}

export interface GenerateTemplateWithGroqInput {
  apiKey: string;
  model: string;
  template: DocumentTemplate;
  topicOrRole: string;
  details: string;
  language: 'English' | 'Indonesian';
  atsOptimized: boolean;
}

export async function generateTemplateWithGroq({
  apiKey,
  model,
  template,
  topicOrRole,
  details,
  language,
  atsOptimized,
}: GenerateTemplateWithGroqInput): Promise<{ title: string; content: JSONContent }> {
  const key = apiKey.trim();
  if (!key) {
    throw new Error('Masukkan Groq API Key terlebih dahulu (console.groq.com).');
  }

  const isResume = template.id === 'resume' || (atsOptimized && template.docKind !== 'presentation');
  const isSlides = template.docKind === 'presentation';

  const systemPrompt = [
    'You are an expert executive document writer and certified ATS (Applicant Tracking System) resume specialist.',
    'Respond ONLY with valid JSON matching this exact TypeScript schema:',
    '{ "title": string, "blocks": Array<{ "type": "heading"|"paragraph"|"bulletList"|"orderedList"|"hr"|"table"|"pageBreak", "level"?: 1|2|3|4, "align"?: "left"|"center"|"right", "text"?: string, "items"?: string[], "rows"?: string[][] }> }',
    `Write entirely in ${language}.`,
    'You may wrap key labels inside text or bullet items with **bold** markers.',
    isSlides
      ? [
          'CRITICAL PRESENTATION SLIDES RULES:',
          '- Generate a complete multi-slide presentation deck (5 to 7 slides from Slide 1 Title through Conclusion).',
          '- Separate EVERY slide using a {"type": "pageBreak"} block between slides.',
          '- Start each slide with a concise heading level 1 ("Slide 1 — ...") or topic title followed by concise bulletList points (3–5 short impactful points per slide).',
          '- Do not write walls of text; keep every slide presentation-ready and scannable.',
        ].join('\n')
      : isResume
      ? [
          'CRITICAL ATS FORMATTING RULES:',
          '- Strictly SINGLE-COLUMN linear layout only. NEVER output "table" blocks in ATS documents.',
          '- NEVER use emojis, decorative symbols, stars, or fancy ASCII bars.',
          '- If generating a CV / Resume: start with Candidate Full Name as heading level 1, followed immediately by a single paragraph line of plain contact info (City, Country | Email | Phone | LinkedIn URL).',
          '- Use standard machine-parsable uppercase heading level 2 sections separated by "hr": PROFESSIONAL SUMMARY, WORK EXPERIENCE, KEY PROJECTS (if applicable), TECHNICAL SKILLS, EDUCATION, CERTIFICATIONS.',
          '- Under WORK EXPERIENCE, list roles reverse-chronologically using "**Role Title — Company Name** | City (MMM YYYY – Present)" and 3–5 concise achievement bullet points starting with strong action verbs and measurable metrics.',
          '- Ensure crisp, natural keyword density for the target role so modern ATS parsers score it cleanly.',
        ].join('\n')
      : [
          `Generate a complete, realistic, publication-ready "${template.name}" document (${template.description}).`,
          'Include clear section headings (levels 1–3), executive summary/overview, well-structured bullet points, and where helpful clean structured tables (for milestones, deliverables, budgets, or schedules).',
          'Avoid placeholder "Lorem ipsum" text—write specific, coherent, domain-authentic content tailored to the topic.',
        ].join('\n'),
  ].join('\n\n');

  const userPrompt = [
    `Template Type: ${template.name}`,
    `ATS-Compliant Mode: ${atsOptimized ? 'YES (Strictly linear, machine-parsable ATS layout)' : 'Standard structured layout'}`,
    `Target Role / Subject / Title: ${topicOrRole.trim() || template.title}`,
    details.trim()
      ? `User Context / Background / Notes:\n${details.trim()}`
      : 'No extra background provided — generate a realistic, comprehensive, high-quality professional draft ready for immediate editing.',
  ].join('\n');

  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model: model || GROQ_MODEL_OPTIONS[0].id,
      temperature: 0.35,
      max_tokens: 3200,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    }),
  });

  if (!response.ok) {
    let message = `Groq API error (${response.status})`;
    try {
      const errJson = await response.json();
      if (errJson?.error?.message) message = errJson.error.message;
    } catch {
      // ignore json parse failure
    }
    throw new Error(message);
  }

  const data = await response.json();
  const rawContent = data?.choices?.[0]?.message?.content;
  if (!rawContent || typeof rawContent !== 'string') {
    throw new Error('Groq API mengembalikan respons kosong.');
  }

  let parsed: AiDocumentPayload;
  try {
    parsed = JSON.parse(rawContent) as AiDocumentPayload;
  } catch {
    const match = rawContent.match(/\{[\s\S]*\}/);
    if (!match) {
      throw new Error('Format JSON dari Groq tidak valid. Silakan coba generate ulang.');
    }
    parsed = JSON.parse(match[0]) as AiDocumentPayload;
  }

  const blocks = Array.isArray(parsed.blocks) ? parsed.blocks : [];
  if (blocks.length === 0) {
    throw new Error('Groq tidak menghasilkan blok konten dokumen.');
  }

  const title =
    (typeof parsed.title === 'string' && parsed.title.trim()) ||
    topicOrRole.trim() ||
    template.title;

  return {
    title,
    content: blueprintToTipTapDoc(blocks, template.id === 'resume' && atsOptimized),
  };
}
