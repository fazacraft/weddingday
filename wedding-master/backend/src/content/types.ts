/*
 * Ma'lumot sahifalarining (matn namunalari, maqolalar, shartlar, hamkorlik)
 * tuzilishi. Server shu JSON'dan HTML snapshot yasaydi, frontend esa xuddi
 * shu JSON'ni (window.__PAGE__ yoki /api/content/...) React bilan chizadi.
 * Frontend'dagi pages/content/types.ts shu fayl bilan bir xil turishi kerak.
 */

/** Matn bo'lagi: oddiy matn, qalin yoki havola ("/matnlar" — sayt ichida, "https://..." — tashqi). */
export type Span = string | { b: string } | { a: string; href: string };

export type Block =
  | { type: 'h2'; text: string; id?: string }
  | { type: 'h3'; text: string }
  | { type: 'p'; spans: Span[] }
  | { type: 'ul' | 'ol'; items: Span[][] }
  | { type: 'note'; spans: Span[] }
  | { type: 'table'; head: string[]; rows: string[][] }
  | { type: 'facts'; items: { label: string; value: string; text: string }[] }
  | { type: 'cta'; title: string; text: string; href: string; label: string };

export interface Crumb {
  name: string;
  path: string;
}

export interface Sample {
  /** "Rasmiy", "Samimiy", "Qisqa", "Duo bilan" */
  tone: string;
  text: string;
}

export interface SampleSection {
  /** Sahifa ichidagi langar: /matnlar#nikoh-toyi */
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
  /** Sayt ichidagi yo'l, BASE_PATH'siz: "/maqolalar/taklifnoma-matni-yozish" */
  path: string;
  /** <title> */
  title: string;
  /** <meta name="description"> */
  description: string;
  h1: string;
  lead: string;
  breadcrumbs: Crumb[];
  /** Oxirgi o'zgarish sanasi, "YYYY-MM-DD" */
  updated?: string;
}

export type ContentPage =
  | (PageBase & { kind: 'samples'; sections: SampleSection[]; blocks: Block[] })
  | (PageBase & { kind: 'articles'; articles: ArticleCard[] })
  | (PageBase & { kind: 'article'; published: string; readMinutes: number; blocks: Block[]; related: ArticleCard[] })
  | (PageBase & { kind: 'doc'; blocks: Block[] });

/** Matnlarda ishlatiladigan sayt ma'lumotlari (so'rov manziliga qarab). */
export interface ContentContext {
  /** "beluga.uz" yoki "beluga.uz/erbotayev" — matnda ko'rsatish uchun */
  host: string;
}
