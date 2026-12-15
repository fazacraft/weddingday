import { escapeHtml as e } from '../services/invitationPage';
import { TG_CHANNEL } from './facts';
import type { ArticleCard, Block, ContentPage, Span } from './types';

/*
 * Sahifaning JS'siz o'qiladigan HTML ko'rinishi (qidiruv tizimlari va AI
 * crawler'lar uchun). Brauzerda JS yoqilgan bo'lsa yashiriladi, o'rniga React
 * xuddi shu ma'lumotdan chiroyli sahifani chizadi.
 */

const UZ_MONTHS = [
  'yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun',
  'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr',
];

/** "2026-11-20" → "2026-yil 20-noyabr" (frontend'dagi formatUzDate bilan bir xil) */
export function formatUzDate(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  return y && m && d ? `${y}-yil ${d}-${UZ_MONTHS[m - 1]}` : date;
}

/** Saytdagi barcha sahifalar pastida turadigan havolalar (frontend SiteFooter bilan bir xil). */
export const FOOTER_LINKS: { href: string; label: string }[] = [
  { href: '/matnlar', label: 'Matn namunalari' },
  { href: '/maqolalar', label: 'Maqolalar' },
  { href: '/hamkorlik', label: 'Hamkorlik' },
  { href: '/shartlar', label: 'Foydalanish shartlari' },
  { href: '/maxfiylik', label: 'Maxfiylik siyosati' },
  { href: `https://t.me/${TG_CHANNEL}`, label: 'Telegram kanal' },
];

export function linkHtml(href: string, label: string, basePath: string): string {
  const external = /^https?:\/\//.test(href);
  const url = external ? href : basePath + href;
  return `<a href="${e(url)}"${external ? ' rel="noopener"' : ''}>${e(label)}</a>`;
}

export function footerHtml(basePath: string): string {
  return `<footer><p>${FOOTER_LINKS.map((l) => linkHtml(l.href, l.label, basePath)).join(' · ')}</p></footer>`;
}

function spansHtml(spans: Span[], basePath: string): string {
  return spans
    .map((s) => {
      if (typeof s === 'string') return e(s);
      if ('b' in s) return `<strong>${e(s.b)}</strong>`;
      return linkHtml(s.href, s.a, basePath);
    })
    .join('');
}

function blockHtml(block: Block, basePath: string): string {
  switch (block.type) {
    case 'h2':
      return `<h2${block.id ? ` id="${e(block.id)}"` : ''}>${e(block.text)}</h2>`;
    case 'h3':
      return `<h3>${e(block.text)}</h3>`;
    case 'p':
      return `<p>${spansHtml(block.spans, basePath)}</p>`;
    case 'note':
      return `<aside><p>${spansHtml(block.spans, basePath)}</p></aside>`;
    case 'ul':
    case 'ol':
      return `<${block.type}>${block.items.map((i) => `<li>${spansHtml(i, basePath)}</li>`).join('')}</${block.type}>`;
    case 'table':
      return (
        `<table><thead><tr>${block.head.map((h) => `<th>${e(h)}</th>`).join('')}</tr></thead><tbody>` +
        block.rows.map((row) => `<tr>${row.map((c, i) => (i === 0 ? `<th>${e(c)}</th>` : `<td>${e(c)}</td>`)).join('')}</tr>`).join('') +
        '</tbody></table>'
      );
    case 'facts':
      return `<dl>${block.items.map((f) => `<dt>${e(f.label)}</dt><dd><strong>${e(f.value)}</strong>, ${e(f.text)}</dd>`).join('')}</dl>`;
    case 'cta':
      return `<p><strong>${e(block.title)}</strong> ${e(block.text)} ${linkHtml(block.href, block.label, basePath)}</p>`;
  }
}

export function blocksHtml(blocks: Block[], basePath: string): string {
  return blocks.map((b) => blockHtml(b, basePath)).join('');
}

function cardsHtml(cards: ArticleCard[], basePath: string, heading: 'h2' | 'h3'): string {
  return cards
    .map((c) => `<${heading}>${linkHtml(c.path, c.title, basePath)}</${heading}><p>${e(c.description)}</p>`)
    .join('');
}

function bodyHtml(page: ContentPage, basePath: string): string {
  switch (page.kind) {
    case 'samples':
      return (
        `<p>${page.sections.map((s) => linkHtml(`${page.path}#${s.id}`, s.title, basePath)).join(' · ')}</p>` +
        page.sections
          .map(
            (s) =>
              `<section id="${e(s.id)}"><h2>${e(s.title)}</h2><p>${e(s.intro)}</p><ol>` +
              s.samples.map((x) => `<li><p><strong>${e(x.tone)}.</strong> ${e(x.text)}</p></li>`).join('') +
              '</ol></section>'
          )
          .join('') +
        blocksHtml(page.blocks, basePath)
      );
    case 'articles':
      return cardsHtml(page.articles, basePath, 'h2');
    case 'article':
      return (
        blocksHtml(page.blocks, basePath) +
        (page.related.length ? `<h2>Boshqa maqolalar</h2>${cardsHtml(page.related, basePath, 'h3')}` : '')
      );
    case 'doc':
      return blocksHtml(page.blocks, basePath);
  }
}

export function pageSnapshotHtml(page: ContentPage, basePath: string): string {
  const crumbs = page.breadcrumbs
    .slice(0, -1)
    .map((c) => linkHtml(c.path, c.name, basePath))
    .join(' › ');
  const dates =
    page.kind === 'article'
      ? `${formatUzDate(page.published)} · ${page.readMinutes} daqiqa o'qish`
      : page.updated && page.kind === 'doc'
        ? `Oxirgi o'zgarish: ${formatUzDate(page.updated)}`
        : '';
  return [
    '<main data-prerender style="max-width:44rem;margin:0 auto;padding:2rem 1rem;line-height:1.6">',
    crumbs ? `<nav aria-label="Yo'l">${crumbs}</nav>` : '',
    '<article>',
    `<h1>${e(page.h1)}</h1>`,
    `<p>${e(page.lead)}</p>`,
    dates ? `<p><small>${e(dates)}</small></p>` : '',
    bodyHtml(page, basePath),
    '</article>',
    footerHtml(basePath),
    '</main>',
  ].join('');
}
