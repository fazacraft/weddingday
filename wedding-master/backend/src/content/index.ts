import { ARTICLES, type ArticleSource } from './articles';
import { privacyPage, termsPage } from './legal';
import { readMinutes } from './markup';
import { partnerPage } from './partner';
import { samplesPage } from './samples';
import type { ArticleCard, ContentContext, ContentPage } from './types';

export type { ContentPage, ContentContext } from './types';

/*
 * Ma'lumot sahifalarining yagona manbasi. Undan foydalanadiganlar:
 *  - services/seo.ts — HTML snapshot, <head> teglari, sitemap.xml, llms.txt;
 *  - routes/content.ts — /api/content/... (React sahifa almashganda so'raydi);
 *  - frontend pages/content/* — shu JSON'ni chizadi (matnlar frontend'da yo'q).
 */

/** Eski yoki muqobil manzillar → asosiy sahifa (301) */
const REDIRECTS: Record<string, string> = {
  '/oferta': '/shartlar',
};

/** Shu yo'l ostidagi noma'lum sahifa — 404 (masalan, /maqolalar/eski-maqola) */
const SECTION_PREFIXES = ['/maqolalar/'];

function card(article: ArticleSource, ctx: ContentContext): ArticleCard {
  return {
    slug: article.slug,
    path: `/maqolalar/${article.slug}`,
    title: article.h1,
    description: article.description,
    readMinutes: readMinutes(article.blocks(ctx), article.lead),
  };
}

function articlePage(article: ArticleSource, ctx: ContentContext): ContentPage {
  const blocks = article.blocks(ctx);
  return {
    kind: 'article',
    path: `/maqolalar/${article.slug}`,
    title: article.title,
    description: article.description,
    h1: article.h1,
    lead: article.lead,
    breadcrumbs: [
      { name: 'Bosh sahifa', path: '/' },
      { name: 'Maqolalar', path: '/maqolalar' },
      { name: article.h1, path: `/maqolalar/${article.slug}` },
    ],
    published: article.published,
    updated: article.updated,
    readMinutes: readMinutes(blocks, article.lead),
    blocks,
    related: ARTICLES.filter((a) => a.slug !== article.slug).map((a) => card(a, ctx)),
  };
}

function articlesPage(ctx: ContentContext): ContentPage {
  return {
    kind: 'articles',
    path: '/maqolalar',
    title: "Maqolalar: to'y taklifnomasi haqida foydali maslahatlar | Beluga",
    description:
      "Elektron taklifnoma yaratish, taklif matnini yozish, mehmonlarga yuborish va qog'oz taklifnoma bilan " +
      'taqqoslash bo\'yicha maqolalar.',
    h1: 'Maqolalar',
    lead: "Taklifnoma tayyorlash, matn yozish va mehmonlarga yuborish bo'yicha amaliy maslahatlar.",
    breadcrumbs: [
      { name: 'Bosh sahifa', path: '/' },
      { name: 'Maqolalar', path: '/maqolalar' },
    ],
    updated: ARTICLES.map((a) => a.updated).sort().pop(),
    articles: ARTICLES.map((a) => card(a, ctx)),
  };
}

function buildAll(ctx: ContentContext): Map<string, ContentPage> {
  const pages = [
    samplesPage(ctx),
    articlesPage(ctx),
    ...ARTICLES.map((a) => articlePage(a, ctx)),
    termsPage(ctx),
    privacyPage(ctx),
    partnerPage(ctx),
  ];
  return new Map(pages.map((page) => [page.path, page]));
}

/** Sahifalar faqat matndagi sayt manziliga bog'liq — har manzil uchun bir marta yig'iladi. */
const cache = new Map<string, Map<string, ContentPage>>();

function pagesFor(ctx: ContentContext): Map<string, ContentPage> {
  let pages = cache.get(ctx.host);
  if (!pages) {
    // Host sarlavhasi tasodifiy bo'lsa ham xotira o'smasin
    if (cache.size >= 8) cache.clear();
    pages = buildAll(ctx);
    cache.set(ctx.host, pages);
  }
  return pages;
}

/** "/matnlar/" → "/matnlar" */
export function normalizeContentPath(path: string): string {
  return path.replace(/\/+$/, '') || '/';
}

export function getContentPage(path: string, ctx: ContentContext): ContentPage | null {
  return pagesFor(ctx).get(normalizeContentPath(path)) ?? null;
}

export function contentRedirect(path: string): string | null {
  return REDIRECTS[normalizeContentPath(path)] ?? null;
}

/** Ma'lumot bo'limi ichidagi, lekin mavjud bo'lmagan sahifa (404 qaytarish uchun). */
export function isMissingContentPath(path: string, ctx: ContentContext): boolean {
  const normalized = normalizeContentPath(path);
  return SECTION_PREFIXES.some((prefix) => normalized.startsWith(prefix)) && !getContentPage(normalized, ctx);
}

/** Barcha sahifalar (sitemap.xml, llms.txt uchun), ro'yxatdagi tartibda. */
export function listContentPages(ctx: ContentContext): ContentPage[] {
  return [...pagesFor(ctx).values()];
}
