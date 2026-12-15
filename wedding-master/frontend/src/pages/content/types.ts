/*
 * Ma'lumot sahifalari JSON'ining turlari. Matnlarning o'zi frontend'da yo'q:
 * ular backend/src/content/ da yoziladi va server HTML'iga (window.__PAGE__)
 * yoki /api/content/... orqali keladi. Turlar backend/src/content/types.ts
 * bilan bir xil turishi kerak.
 */

export type Span = string | { b: string } | { a: string; href: string };

export type Block =
  | { type: "h2"; text: string; id?: string }
  | { type: "h3"; text: string }
  | { type: "p"; spans: Span[] }
  | { type: "ul" | "ol"; items: Span[][] }
  | { type: "note"; spans: Span[] }
  | { type: "table"; head: string[]; rows: string[][] }
  | { type: "facts"; items: { label: string; value: string; text: string }[] }
  | { type: "cta"; title: string; text: string; href: string; label: string };

export interface Crumb {
  name: string;
  path: string;
}

export interface Sample {
  tone: string;
  text: string;
}

export interface SampleSection {
  id: string;
  title: string;
  intro: string;
  samples: Sample[];
}

export interface ArticleCard {
  slug: string;
  path: string;
  title: string;
  description: string;
  readMinutes: number;
}

interface PageBase {
  path: string;
  title: string;
  description: string;
  h1: string;
  lead: string;
  breadcrumbs: Crumb[];
  updated?: string;
}

export type ContentPageData =
  | (PageBase & { kind: "samples"; sections: SampleSection[]; blocks: Block[] })
  | (PageBase & { kind: "articles"; articles: ArticleCard[] })
  | (PageBase & { kind: "article"; published: string; readMinutes: number; blocks: Block[]; related: ArticleCard[] })
  | (PageBase & { kind: "doc"; blocks: Block[] });
