/*
 * Taklifnoma sahifasini videoga olish ssenariysi va videoning qog'oz ramkasi.
 * Kadr 1080×1920, sayt uning ichida 810×1620 (7:14) — telefon ekrani nisbati,
 * shuning uchun sahifalar kesilmaydi. Hozircha faqat "yasmin": unda har bir
 * bo'lim bitta to'liq ekran. Boshqa shablonlar renderer.ts bilan chiziladi.
 */
import { MONTHS, dateParts, uz } from './text';

/** Sahifaning CSS o'lchami; kadrda 2 baravar aniqlikda. */
export const VIEW = { width: 405, height: 810, scale: 2 };
/** Saytning 1080×1920 kadrdagi joyi (x, y juft son: yuv420p rang qatlami yarim aniqlikda) */
export const SITE_BOX = { x: 134, y: 214, w: 810, h: 1620, r: 30 };
const DISC = 300;

export interface SiteScenario {
  /** Kirish ekranida bosiladigan element */
  open: string;
  /** Bosilgandan bosh sahifa to'liq ochilguncha, s */
  opening: number;
  /** Bosh sahifada to'xtash, s */
  heroHold: number;
  /** To'liq ekranli bo'limlar (birinchisi — bosh sahifa) */
  pages: string;
  /** Videoda ma'nosi yo'q narsalar: bosiladigan tugmalar, kundan-kunga eskiradigan sanoq */
  css: string;
  colors: { paper: string; title: string; ink: string; soft: string; link: string };
}

export const SITE_SCENARIOS: Record<string, SiteScenario> = {
  yasmin: {
    open: '.yr-sleeve',
    opening: 4.6,
    heroHold: 3.6,
    pages: '.yr-page',
    css: '.yr-countdown, .yr-scroll, .yr-venue .yr-buttons { display: none !important; }',
    colors: { paper: '#f6eddc', title: '#c2562b', ink: '#3a2418', soft: '#6b5040', link: '#24646b' },
  },
};

export interface ArtText {
  groomName: string;
  brideName: string;
  date: string;
  time: string;
  venueName: string;
  link: string;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

const FONT_LINK =
  '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300..700;1,9..144,300..700&display=block">';
const GRAIN = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.42  0 0 0 0 0.3  0 0 0 0 0.18  0 0 0 0.1 0'/></filter><rect width='100%25' height='100%25' filter='url(%23n)'/></svg>")`;

const doc = (css: string, body: string) => `<!doctype html><html><head><meta charset="utf-8">${FONT_LINK}<style>
*{box-sizing:border-box;margin:0}
body{width:1080px;height:1920px;overflow:hidden;font-family:Fraunces,"Playfair Display",Georgia,serif}
[data-fit]{white-space:nowrap}${css}</style></head><body>${body}</body></html>`;

function dateLine(text: ArtText): string {
  const d = dateParts(text.date);
  return [d && `${d.year}-yil ${d.day}-${MONTHS[d.month - 1]}`, text.time && `soat ${text.time}`].filter(Boolean).join(', ');
}

/** Ramka: qog'oz, ismlar va sana; sayt joyi shaffof teshik (video ostidan ko'rinadi). */
export function frameHtml(c: SiteScenario['colors'], text: ArtText): string {
  const b = SITE_BOX;
  const hole = `<svg xmlns='http://www.w3.org/2000/svg' width='1080' height='1920'><path fill-rule='evenodd' d='M0 0H1080V1920H0Z M${b.x + b.r} ${b.y}H${b.x + b.w - b.r}A${b.r} ${b.r} 0 0 1 ${b.x + b.w} ${b.y + b.r}V${b.y + b.h - b.r}A${b.r} ${b.r} 0 0 1 ${b.x + b.w - b.r} ${b.y + b.h}H${b.x + b.r}A${b.r} ${b.r} 0 0 1 ${b.x} ${b.y + b.h - b.r}V${b.y + b.r}A${b.r} ${b.r} 0 0 1 ${b.x + b.r} ${b.y}Z'/></svg>`;
  return doc(
    `body{background:transparent}
    .paper{position:absolute;inset:0;background:${c.paper} ${GRAIN};-webkit-mask:url("data:image/svg+xml;utf8,${hole}")}
    .shadow{position:absolute;left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px;border-radius:${b.r}px;box-shadow:0 40px 70px -34px rgba(58,36,24,.5),0 0 0 1.5px rgba(58,36,24,.12)}
    .head{position:absolute;left:70px;right:70px;top:0;height:${b.y}px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding-top:14px}
    .names{font-style:italic;font-weight:500;font-size:70px;line-height:1.1;color:${c.title}}
    .date{font-size:34px;line-height:1.2;color:${c.soft}}`,
    `<div class="paper"><div class="shadow"></div></div>
    <div class="head"><p class="names" data-fit>${esc(uz(`${text.groomName} & ${text.brideName}`))}</p><p class="date" data-fit>${esc(dateLine(text))}</p></div>`
  );
}

/** Yakuniy karta: aylanuvchi plastinka (alohida qatlam) o'rni .hole. */
export function endHtml(c: SiteScenario['colors'], text: ArtText): string {
  return doc(
    `body{background:${c.paper} ${GRAIN};color:${c.ink}}
    .e{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:30px;text-align:center;padding:0 80px}
    .hole{flex:none;width:${DISC}px;height:${DISC}px;margin-bottom:34px;border-radius:50%;box-shadow:0 34px 50px -26px rgba(30,15,5,.75)}
    .e>p,.e>h2{max-width:100%}
    h2{font-style:italic;font-weight:500;font-size:96px;line-height:1.12;color:${c.title}}
    .when{font-size:42px;line-height:1.45;color:${c.soft}}
    .label{margin-top:56px;font-size:38px;color:${c.soft}}
    .link{font-weight:600;font-size:76px;line-height:1.15;color:${c.link}}`,
    `<div class="e"><div class="hole"></div>
    <h2 data-fit>${esc(uz(`${text.groomName} & ${text.brideName}`))}</h2>
    <p class="when">${esc(dateLine(text))}${text.venueName ? `<br>${esc(uz(text.venueName))}` : ''}</p>
    <p class="label">To‘liq taklifnoma:</p>
    <p class="link" data-fit>${esc(text.link)}</p></div>`
  );
}

export function discHtml(c: SiteScenario['colors']): string {
  return doc(
    `body{background:transparent}
    .d{position:absolute;left:0;top:0;width:${DISC}px;height:${DISC}px;border-radius:50%;background:repeating-radial-gradient(circle closest-side,#1d1815 0 2px,#120f0d 2px 5px);box-shadow:inset 0 0 0 4px #0b0908}
    .d span{position:absolute;inset:31%;border-radius:50%;background:${c.title}}
    .d b{position:absolute;left:50%;top:50%;width:14px;height:14px;margin:-7px;border-radius:50%;background:${c.paper}}
    .d i{position:absolute;left:50%;top:36%;width:14px;height:14px;margin-left:-7px;border-radius:50%;background:#f2cf76}`,
    `<div class="d"><span></span><b></b><i></i></div>`
  );
}

export const DISC_SIZE = DISC;
/** Bir qatorga sig'maydigan uzun ism yoki havolani kichraytiradi; .hole joyini qaytaradi. */
export const FIT_SCRIPT = `(async () => {
  await Promise.race([
    (async () => { await Promise.all([...document.querySelectorAll('link')].map((l) => l.sheet ? 0 : new Promise((r) => { l.onload = l.onerror = r; }))); await document.fonts.ready; })(),
    new Promise((r) => setTimeout(r, 10000)),
  ]);
  for (const el of document.querySelectorAll('[data-fit]')) {
    const room = el.parentElement.clientWidth - parseFloat(getComputedStyle(el.parentElement).paddingLeft) * 2;
    let size = parseFloat(getComputedStyle(el).fontSize);
    while (el.scrollWidth > room && size > 20) { size -= 2; el.style.fontSize = size + 'px'; }
    if (el.scrollWidth > room) el.style.whiteSpace = 'normal';
  }
  const hole = document.querySelector('.hole');
  if (!hole) return null;
  const r = hole.getBoundingClientRect();
  return { x: Math.round(r.left), y: Math.round(r.top) };
})()`;
