import type { Block, Span } from './types';

/*
 * Kontentni qulay yozish uchun yordamchilar. Matn ichida ikki xil belgi bor:
 *   **qalin**          → { b: "qalin" }
 *   [matn](/manzil)    → { a: "matn", href: "/manzil" }
 * Qolgani oddiy matn. HTML ishlatilmaydi — server ham, React ham tayyor
 * bo'laklarni o'zi xavfsiz chizadi.
 */

const INLINE = /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;

export function spans(text: string): Span[] {
  const out: Span[] = [];
  let last = 0;
  for (const m of text.matchAll(INLINE)) {
    const at = m.index ?? 0;
    if (at > last) out.push(text.slice(last, at));
    out.push(m[1] !== undefined ? { b: m[1] } : { a: m[2], href: m[3] });
    last = at + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export const h2 = (text: string, id?: string): Block => ({ type: 'h2', text, ...(id ? { id } : {}) });
export const h3 = (text: string): Block => ({ type: 'h3', text });
export const p = (text: string): Block => ({ type: 'p', spans: spans(text) });
export const note = (text: string): Block => ({ type: 'note', spans: spans(text) });
export const ul = (...items: string[]): Block => ({ type: 'ul', items: items.map(spans) });
export const ol = (...items: string[]): Block => ({ type: 'ol', items: items.map(spans) });
export const table = (head: string[], rows: string[][]): Block => ({ type: 'table', head, rows });
export const cta = (title: string, text: string, href: string, label: string): Block => ({
  type: 'cta',
  title,
  text,
  href,
  label,
});

/** Span'ning ko'rinadigan matni (so'z sanash, oddiy matnli eksport uchun). */
export function spanText(span: Span): string {
  if (typeof span === 'string') return span;
  return 'b' in span ? span.b : span.a;
}

/** Blokning ko'rinadigan matni — o'qish vaqtini hisoblash uchun. */
export function blockText(block: Block): string {
  switch (block.type) {
    case 'h2':
    case 'h3':
      return block.text;
    case 'p':
    case 'note':
      return block.spans.map(spanText).join('');
    case 'ul':
    case 'ol':
      return block.items.map((item) => item.map(spanText).join('')).join(' ');
    case 'table':
      return [...block.head, ...block.rows.flat()].join(' ');
    case 'facts':
      return block.items.map((f) => `${f.label} ${f.value} ${f.text}`).join(' ');
    case 'cta':
      return `${block.title} ${block.text}`;
  }
}

/** O'rtacha 170 so'z/daqiqa (o'zbekcha so'zlar uzunroq), kamida 1 daqiqa. */
export function readMinutes(blocks: Block[], lead = ''): number {
  const words = [lead, ...blocks.map(blockText)].join(' ').split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 170));
}
