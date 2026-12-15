import { SELECTABLE_TEMPLATE_KEYS, type TemplateKey } from '../models/Invitation';
import {
  getContentPage,
  isMissingContentPath,
  listContentPages,
  type ContentContext,
  type ContentPage,
} from '../content';
import { footerHtml, pageSnapshotHtml } from '../content/html';
import { SAMPLE_SECTIONS } from '../content/samples';
import { formatSum, PARTNER_DEFAULT_COMMISSION, PARTNER_DEFAULT_DISCOUNT, TRIAL_DEVICE_LIMIT } from './business';
import { escapeHtml, inlineJson } from './invitationPage';
import { PAYMENT_PRICE } from './telegram';
import { TEMPLATE_NAMES } from './templateNames';

/*
 * Qidiruv tizimlari va AI yordamchilar saytni o'qiy olishi uchun.
 *
 * Sayt SPA: server bo'sh <div id="root"> beradi, matnni brauzerda JS chizadi.
 * JS ishlatmaydigan botlar (AI crawler'larning ko'pi) shuning uchun hech narsa
 * ko'rmaydi. Bu yerda bitta manbadan to'rtta narsa chiqadi:
 *  - /robots.txt, /sitemap.xml — nimani o'qish mumkinligi va sahifalar ro'yxati;
 *  - /llms.txt — sayt nima ekani, narx va imkoniyatlar oddiy matnda;
 *  - bosh sahifa HTML'iga o'sha matn va schema.org ma'lumoti.
 * Ma'lumot sahifalari (/matnlar, /maqolalar, /shartlar, ...) esa content/
 * papkasidan keladi: ularning HTML'i, sarlavhalari va window.__PAGE__ shu yerda
 * (createContentPageRenderer) qo'shiladi.
 *
 * Matnlar frontend'dagi pages/LandingPage.tsx bilan bir xil ma'noda turishi
 * kerak — u yerda savol-javob yoki imkoniyat o'zgarsa, shu yerda ham o'zgartiring.
 * Narx va shablonlar ro'yxati o'zi yangilanadi (PAYMENT_PRICE, SELECTABLE_TEMPLATE_KEYS).
 */

const SITE_NAME = 'Beluga';
const TAGLINE = "onlayn to'y taklifnomasi";
const SUPPORT_BOT = (process.env.TG_BOT_USERNAME ?? '').replace(/^@/, '');

/** Record<TemplateKey, …> — yangi shablon qo'shilib, tavsifi unutilsa build xato beradi. */
const TEMPLATE_TAGLINES: Record<TemplateKey, string> = {
  bog: 'Yashil arka, kaptarlar va gul yaproqlari',
  anor: 'Muhrlangan konvert, karnaylar va anor novdalari',
  atirgul: 'Oq-pushti konvert, atirgul novdalari va yaproqlar',
  kuz: "Kanop ip bilan bog'langan kraft karta va kuz barglari",
  osmon: "Oltin muhrli qog'oz konvert, bulutlar va moviy ranglar",
  registon: "O'yma darvoza ochiladi — Registon manzarasi, firuza naqshlar va anor bog'i",
  yasmin: 'Vinil plastinka, Bayrut yozi va yasmin gullari',
};

const EVENTS = ["nikoh to'yi", "fotiha to'yi", 'kelin salom', 'qiz bazmi', "sunnat to'yi"];

const LEAD =
  'Shablonni tanlaysiz, ismlar va sanani kiritasiz, mehmonlarga esa bitta havola yuborasiz. ' +
  "Ularning javoblari va tilaklari kabinetingizda yig'iladi.";

interface Item {
  title: string;
  text: string;
}

const FEATURES: Item[] = [
  { title: 'Shaxsiy havola', text: "Har bir juftlik o'z manzilini oladi. Band yoki bo'shligini darhol ko'rsatamiz." },
  {
    title: 'Ismli havolalar',
    text: "Kabinetda mehmonlar ro'yxatini kiritasiz, har biri o'z havolasini oladi. Kim ochgani va kim javob bergani ko'rinib turadi.",
  },
  {
    title: 'Kelaman / kelolmayman',
    text: "Mehmonlar javob beradi, siz kabinetda nechta odam kelishini ko'rasiz. Xohlasangiz, har bir javob Telegram'ga ham keladi.",
  },
  { title: 'Tilaklar devori', text: "Tabriklar real vaqtda paydo bo'ladi. Keraksizini kabinetdan o'chirasiz." },
  { title: 'Xarita va sanoq', text: "Google va Yandex xarita tugmalari, to'ygacha qolgan kun-soatlar." },
  { title: 'Musiqa va rasm', text: "O'z qo'shig'ingiz va suratingizni yuklang yoki shablonnikini qoldiring." },
];

/** Sayt manzili bilan bog'liq matnlar: `host` — "beluga.uz" ko'rinishida. */
function steps(host: string): Item[] {
  return [
    { title: 'Shablonni tanlang', text: "Har bir shablonni oldindan mehmon ko'zi bilan jonli ko'rib chiqing." },
    { title: "Ma'lumotlarni kiriting", text: "Ismlar, sana, to'yxona, dastur, rasm va musiqa. Hammasi yonida jonli ko'rinadi." },
    {
      title: "To'lovni qiling",
      text: `Narxi ${PAYMENT_PRICE}. Kartaga o'tkazib, chekni shu saytga yuklaysiz. Chek tekshirilgach taklifnoma faollashtiriladi.`,
    },
    {
      title: 'Havolani yuboring',
      text: `Mehmonlarga ${host}/sizning-ismingiz havolasini Telegram, Instagram yoki QR kod orqali yuborasiz.`,
    },
  ];
}

function faq(host: string): { q: string; a: string }[] {
  return [
    {
      q: "To'lov qanday qilinadi?",
      a:
        `Narxi ${PAYMENT_PRICE}, bir taklifnoma uchun bir marta to'lanadi. Taklifnomani to'ldirib "Nashr qilish"ni bosgach, ` +
        "kabinetingizda karta raqami chiqadi. Summani o'tkazib, chekni (rasm yoki PDF) shu yerga yuklaysiz. " +
        'Chek tekshirilgach havolangiz faollashtiriladi. Telegram shart emas.',
    },
    {
      q: "To'lovdan oldin ko'rib chiqsa bo'ladimi?",
      a:
        "Ha. Shablonlarni va o'z taklifnomangizni yaratish jarayonida jonli ko'rasiz. " +
        `Saqlagandan keyin havolani yaqinlaringizga ham ko'rsatishingiz mumkin: to'lovgacha u ${TRIAL_DEVICE_LIMIT} ta qurilmada ochiladi. ` +
        "To'lov tasdiqlangach cheklov olinadi, havola o'zgarmaydi.",
    },
    {
      q: "Havolani keyin o'zgartirsa bo'ladimi?",
      a: "Ha, kabinetdagi tahrirlash bo'limidan. Faqat eski havolani yuborgan mehmonlarga yangisini qayta jo'natishni unutmang.",
    },
    {
      q: "Ro'yxatdan o'tmasdan boshlasa bo'ladimi?",
      a: "Ha. Taklifnomani to'ldirib, natijani ko'rib chiqasiz. Kirish faqat nashr qilish paytida so'raladi, qoralamangiz yo'qolmaydi.",
    },
    {
      q: "Mehmon ismini qanday qo'shaman?",
      a:
        `Kabinetdagi "Ismli havolalar" bo'limiga mehmonlar ismini har qatorga bittadan yozing. Har biriga alohida havola ` +
        `va tayyor xabar matni chiqadi: taklifnoma mehmonni "Hurmatli Akmal aka" deb kutib oladi. Tez yo'li ham bor: ` +
        `havolaning oxiriga ?name= va ismni qo'shing, masalan ${host}/mirodil-jasmina?name=Akmal aka.`,
    },
  ];
}

/** "https://beluga.uz" → "beluga.uz" (matnda ko'rsatish uchun) */
function hostOf(base: string): string {
  return base.replace(/^https?:\/\//, '');
}

/** Hamma ko'ra oladigan platforma sahifalari (taklifnomalar bu ro'yxatga kirmaydi). */
function publicPaths(): string[] {
  return ['/', '/yaratish', '/namunalar', ...SELECTABLE_TEMPLATE_KEYS.map((key) => `/shablonlar/${key}`)];
}

/** `basePath` — sayt domen ichidagi yo'lda bo'lsa (masalan "/erbotayev"), aks holda "". */
export function robotsTxt(base: string, basePath: string): string {
  const closed = ['/api/', '/admin', '/kabinet', '/korinish', '/kirish', '/royxatdan-otish'];
  return [
    'User-agent: *',
    'Allow: /',
    ...closed.map((p) => `Disallow: ${basePath}${p}`),
    '',
    `Sitemap: ${base}/sitemap.xml`,
    '',
  ].join('\n');
}

export function sitemapXml(base: string): string {
  const url = (path: string, lastmod?: string) =>
    `  <url><loc>${escapeHtml(base + path)}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}</url>`;
  const urls = [
    ...publicPaths().map((p) => url(p)),
    ...listContentPages(contentContext(base)).map((page) => url(page.path, page.updated)),
  ];
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n');
}

/** https://llmstxt.org — AI yordamchilar uchun qisqa, oddiy matnli tavsif. */
export function llmsTxt(base: string): string {
  const host = hostOf(base);
  const numbered = (items: Item[]) => items.map((s, i) => `${i + 1}. ${s.title}: ${s.text}`);
  const bullets = (items: Item[]) => items.map((f) => `- ${f.title}: ${f.text}`);
  return [
    `# ${SITE_NAME} (${host})`,
    '',
    `> ${SITE_NAME} (${host}) is an online wedding invitation builder for Uzbekistan. A couple picks a template, ` +
      'enters names, date, venue, programme, photos and music, and gets a personal invitation website at ' +
      `${host}/their-names to send to guests via Telegram, Instagram or a QR code. Price: ${PAYMENT_PRICE} ` +
      "(Uzbek so'm), paid once per invitation. The site is in Uzbek.",
    '',
    'Key facts:',
    '',
    `- What it is: a website builder for electronic wedding invitations (Uzbek: "${TAGLINE}", "elektron taklifnoma").`,
    `- Events: ${EVENTS.join(', ')}, or any custom event title.`,
    `- Templates: ${SELECTABLE_TEMPLATE_KEYS.map((key) => TEMPLATE_NAMES[key]).join(', ')}.`,
    '- For guests: RSVP (coming / not coming, number of people), a live wishes wall, Google Maps and Yandex Maps buttons, ' +
      'a countdown, music and a photo gallery.',
    `- Named guest links: the owner enters a guest list in the dashboard and each guest gets a personal link ` +
      `(${host}/<slug>?m=<code>) that greets them by name; the dashboard shows who opened the invitation and who replied. ` +
      'A quick alternative is adding ?name= to the link.',
    `- Telegram notifications: the owner can connect the @${SUPPORT_BOT || 'belugayordam_bot'} bot to get new RSVPs and wishes in Telegram.`,
    `- Price: ${PAYMENT_PRICE}, once per invitation. Building and previewing needs no payment and no registration. ` +
      `Before payment the saved invitation link works as a trial on up to ${TRIAL_DEVICE_LIMIT} devices; ` +
      'after payment is confirmed the limit is removed and the link stays the same.',
    '- Payment: transfer to the card shown in the dashboard, then upload the receipt on the site. It is checked by hand.',
    '- Refunds: full refund if an invitation is rejected and the owner does not fix and resubmit it; no refund after activation.',
    `- Partner programme: photo studios, wedding halls, event organisers and bloggers get a promo code; their client pays ` +
      `${formatSum(PARTNER_DEFAULT_DISCOUNT)} less and the partner earns ${formatSum(PARTNER_DEFAULT_COMMISSION)} per paid invitation.`,
    '',
    `**${SITE_NAME} nima?** ${SITE_NAME} — ${TAGLINE}. ${LEAD}`,
    '',
    '**Qanday ishlaydi**',
    '',
    ...numbered(steps(host)),
    '',
    '**Imkoniyatlar**',
    '',
    ...bullets(FEATURES),
    '',
    "**Ko'p so'raladigan savollar**",
    '',
    ...faq(host).map((f) => `- ${f.q} ${f.a}`),
    '',
    '## Sahifalar',
    '',
    `- [Bosh sahifa](${base}/): xizmat tavsifi, narx, savol-javoblar`,
    `- [Taklifnoma yaratish](${base}/yaratish): ro'yxatdan o'tmasdan boshlash mumkin`,
    `- [Namunalar](${base}/namunalar): juftliklar yaratgan tayyor taklifnomalar`,
    ...(SUPPORT_BOT ? [`- [Telegram yordam boti](https://t.me/${SUPPORT_BOT}): savollar uchun`] : []),
    '',
    ...contentLlmsSection(base),
    '',
    '## Shablonlar',
    '',
    ...SELECTABLE_TEMPLATE_KEYS.map(
      (key) => `- [${TEMPLATE_NAMES[key]}](${base}/shablonlar/${key}): ${TEMPLATE_TAGLINES[key]}`
    ),
    '',
  ].join('\n');
}

/** schema.org — sayt, xizmat (narxi bilan) va savol-javoblar. */
function structuredData(base: string): unknown {
  const host = hostOf(base);
  const amount = PAYMENT_PRICE.replace(/\D/g, '');
  // Narx "39 000 so'm" ko'rinishida bo'lsagina raqam sifatida beriladi
  const offer =
    amount && /so.?m|sum|uzs/i.test(PAYMENT_PRICE)
      ? { '@type': 'Offer', price: amount, priceCurrency: 'UZS', url: `${base}/yaratish` }
      : undefined;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${base}/#website`,
        url: `${base}/`,
        name: SITE_NAME,
        alternateName: host,
        inLanguage: 'uz',
        description: LEAD,
      },
      {
        '@type': 'Service',
        '@id': `${base}/#service`,
        name: `${SITE_NAME} — ${TAGLINE}`,
        serviceType: 'Online wedding invitation website builder',
        url: `${base}/`,
        description: LEAD,
        provider: { '@type': 'Organization', name: SITE_NAME, url: `${base}/` },
        areaServed: { '@type': 'Country', name: 'Uzbekistan' },
        ...(offer ? { offers: offer } : {}),
      },
      {
        '@type': 'FAQPage',
        '@id': `${base}/#faq`,
        mainEntity: faq(host).map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      },
    ],
  };
}

/** Bosh sahifaning JS'siz ham o'qiladigan matni (React ishga tushgach o'rnini ilova egallaydi). */
function landingSnapshot(base: string, basePath: string): string {
  const host = hostOf(base);
  const e = escapeHtml;
  const link = (path: string, label: string) => `<a href="${e(basePath + path)}">${e(label)}</a>`;
  const list = (tag: 'ol' | 'ul', items: Item[]) =>
    `<${tag}>${items.map((i) => `<li><strong>${e(i.title)}.</strong> ${e(i.text)}</li>`).join('')}</${tag}>`;
  return [
    '<main data-prerender style="max-width:44rem;margin:0 auto;padding:2rem 1rem;line-height:1.6">',
    `<h1>${e(`${SITE_NAME} — ${TAGLINE}`)}</h1>`,
    `<p>${e("To'yingizga munosib taklifnoma bitta havolada.")} ${e(LEAD)}</p>`,
    `<p>${link('/yaratish', 'Taklifnoma yaratish')} · ${link('/namunalar', 'Namunalar')}</p>`,
    '<h2>Qanday ishlaydi</h2>',
    list('ol', steps(host)),
    '<h2>Shablonlar</h2>',
    `<ul>${SELECTABLE_TEMPLATE_KEYS.map(
      (key) => `<li>${link(`/shablonlar/${key}`, TEMPLATE_NAMES[key])} — ${e(TEMPLATE_TAGLINES[key])}</li>`
    ).join('')}</ul>`,
    '<h2>Imkoniyatlar</h2>',
    list('ul', FEATURES),
    `<p>${e(`Taklifnoma turlari: ${EVENTS.join(', ')}.`)}</p>`,
    `<h2>${e("Narx va to'lov")}</h2>`,
    `<p>${e(`Narxi: ${PAYMENT_PRICE}, bir taklifnoma uchun bir marta.`)}</p>`,
    `<h2>${e("Ko'p so'raladigan savollar")}</h2>`,
    ...faq(host).map((f) => `<h3>${e(f.q)}</h3><p>${e(f.a)}</p>`),
    SUPPORT_BOT ? `<p>Savollar uchun Telegram: <a href="https://t.me/${e(SUPPORT_BOT)}">@${e(SUPPORT_BOT)}</a></p>` : '',
    footerHtml(basePath),
    '</main>',
  ].join('');
}

const ROOT = '<div id="root"></div>';

/**
 * Bosh sahifa ("/") uchun index.html: sahifa matni #root ichida va schema.org
 * ma'lumoti <head>da. JS yoqilgan brauzerda matn darhol yashiriladi (ilova
 * yuklanguncha "yalang'och" matn ko'rinib qolmasin), React uni o'zi almashtiradi.
 */
export function createLandingPageRenderer(indexHtml: string, basePath: string) {
  if (!indexHtml.includes(ROOT)) {
    console.warn("index.html'da bo'sh #root topilmadi — bosh sahifa matni HTML'ga qo'shilmaydi");
  }
  return function renderLandingPage(origin: string): string {
    const base = `${origin}${basePath}`;
    const head = [
      `<link rel="canonical" href="${escapeHtml(base)}/" />`,
      `<meta property="og:url" content="${escapeHtml(base)}/" />`,
      `<meta property="og:site_name" content="${SITE_NAME}" />`,
      `<script type="application/ld+json">${inlineJson(structuredData(base))}</script>`,
      `<script>document.documentElement.classList.add('js')</script>`,
      `<style>.js [data-prerender]{display:none}</style>`,
    ].join('\n    ');
    return indexHtml
      .replace('</head>', () => `    ${head}\n  </head>`)
      .replace(ROOT, () => `<div id="root">${landingSnapshot(base, basePath)}</div>`);
  };
}

/* ── Ma'lumot sahifalari: /matnlar, /maqolalar, /shartlar, /maxfiylik, /hamkorlik ── */

function contentContext(base: string): ContentContext {
  return { host: hostOf(base) };
}

/** llms.txt'dagi "Foydali sahifalar" bo'limi */
function contentLlmsSection(base: string): string[] {
  const pages = listContentPages(contentContext(base));
  const line = (page: ContentPage) => `- [${page.h1}](${base}${page.path}): ${page.description}`;
  const articles = pages.filter((page) => page.kind === 'article');
  const samples = pages.find((page) => page.kind === 'samples');
  return [
    '## Foydali sahifalar',
    '',
    ...(samples
      ? [line(samples), ...SAMPLE_SECTIONS.map((s) => `  - [${s.title}](${base}${samples.path}#${s.id}): ${s.intro}`)]
      : []),
    ...pages.filter((page) => page.kind === 'articles').map(line),
    ...articles.map((page) => `  ${line(page)}`),
    ...pages.filter((page) => page.kind === 'doc').map(line),
  ];
}

/** schema.org: maqola uchun Article, qolganlari uchun WebPage/CollectionPage + BreadcrumbList. */
function contentStructuredData(page: ContentPage, base: string): unknown {
  const url = `${base}${page.path}`;
  const website = { '@type': 'WebSite', '@id': `${base}/#website`, url: `${base}/`, name: SITE_NAME };
  const organization = {
    '@type': 'Organization',
    name: SITE_NAME,
    url: `${base}/`,
    logo: { '@type': 'ImageObject', url: `${base}/brand/beluga-cat.jpg` },
  };
  const main =
    page.kind === 'article'
      ? {
          '@type': 'Article',
          '@id': `${url}#article`,
          headline: page.h1,
          description: page.description,
          inLanguage: 'uz',
          datePublished: page.published,
          dateModified: page.updated ?? page.published,
          author: organization,
          publisher: organization,
          image: `${base}/brand/beluga-cat.jpg`,
          mainEntityOfPage: url,
          url,
          isPartOf: website,
        }
      : {
          '@type': page.kind === 'doc' ? 'WebPage' : 'CollectionPage',
          '@id': `${url}#webpage`,
          name: page.h1,
          description: page.description,
          inLanguage: 'uz',
          url,
          ...(page.updated ? { dateModified: page.updated } : {}),
          isPartOf: website,
        };
  const breadcrumbs = {
    '@type': 'BreadcrumbList',
    itemListElement: page.breadcrumbs.map((crumb, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: crumb.name,
      item: `${base}${crumb.path === '/' ? '/' : crumb.path}`,
    })),
  };
  return { '@context': 'https://schema.org', '@graph': [main, breadcrumbs] };
}

/** index.html'dagi umumiy sarlavha teglari — sahifaga xoslari bilan almashtiriladi. */
function stripDefaultHead(html: string): string {
  return html
    .replace(/<title>[\s\S]*?<\/title>/, '')
    .replace(/<meta\s+name="description"[\s\S]*?\/>/, '')
    .replace(/<meta\s+property="og:(title|description|type)"[\s\S]*?\/>/g, '');
}

/**
 * Ma'lumot sahifalari uchun index.html: o'z sarlavhasi, description, canonical,
 * Open Graph, schema.org, sahifa matni #root ichida va window.__PAGE__ (React
 * shu JSON'dan chizadi — /api/content'ga alohida so'rov ketmaydi).
 * Ma'lumot sahifasi bo'lmagan yo'l uchun null; /maqolalar/<noma'lum> — 404.
 */
export function createContentPageRenderer(indexHtml: string, basePath: string) {
  return function renderContentPage(requestPath: string, origin: string): { html: string; status: number } | null {
    const base = `${origin}${basePath}`;
    const ctx = contentContext(base);
    const page = getContentPage(requestPath, ctx);
    if (!page) {
      if (!isMissingContentPath(requestPath, ctx)) return null;
      const html = indexHtml.replace('</head>', () => `    <meta name="robots" content="noindex" />\n  </head>`);
      return { html, status: 404 };
    }
    const url = `${base}${page.path}`;
    const head = [
      `<title>${escapeHtml(page.title)}</title>`,
      `<meta name="description" content="${escapeHtml(page.description)}" />`,
      `<link rel="canonical" href="${escapeHtml(url)}" />`,
      `<meta property="og:type" content="${page.kind === 'article' ? 'article' : 'website'}" />`,
      `<meta property="og:title" content="${escapeHtml(page.h1)}" />`,
      `<meta property="og:description" content="${escapeHtml(page.description)}" />`,
      `<meta property="og:url" content="${escapeHtml(url)}" />`,
      `<meta property="og:site_name" content="${SITE_NAME}" />`,
      page.kind === 'article' && `<meta property="article:published_time" content="${page.published}" />`,
      page.kind === 'article' && page.updated && `<meta property="article:modified_time" content="${page.updated}" />`,
      `<script type="application/ld+json">${inlineJson(contentStructuredData(page, base))}</script>`,
      `<script>window.__PAGE__=${inlineJson(page)}</script>`,
      `<script>document.documentElement.classList.add('js')</script>`,
      `<style>.js [data-prerender]{display:none}</style>`,
    ]
      .filter(Boolean)
      .join('\n    ');
    const html = stripDefaultHead(indexHtml)
      .replace('</head>', () => `    ${head}\n  </head>`)
      .replace(ROOT, () => `<div id="root">${pageSnapshotHtml(page, basePath)}</div>`);
    return { html, status: 200 };
  };
}
