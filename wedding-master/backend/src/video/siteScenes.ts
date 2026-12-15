/*
 * Taklifnoma sahifasini videoga olish ssenariylari va videoning qog'oz ramkasi.
 * Kadr 1080×1920, sayt uning ichida 810×1620 (7:14) — telefon ekrani nisbati,
 * shuning uchun sahifalar kesilmaydi.
 *
 * Har bir shablonning o'z yozuvi bor (rang, shrift, yakuniy belgi, yashiriladigan
 * joylar). Yozuvi yo'q shablon DEFAULT_SCENARIO bilan olinadi — yangi shablon
 * qo'shilganda video darhol ishlaydi. Ochish tugmasi OPEN_BUTTON bilan topiladi.
 */
import { MONTHS, dateParts, uz } from './text';

/** Sahifaning CSS o'lchami; kadrda 2 baravar aniqlikda. */
export const VIEW = { width: 405, height: 810, scale: 2 };
/** Saytning 1080×1920 kadrdagi joyi (x, y juft son: yuv420p rang qatlami yarim aniqlikda) */
export const SITE_BOX = { x: 134, y: 214, w: 810, h: 1620, r: 30 };
export const DISC_SIZE = 300;

/** Kirish ekranidagi ochish tugmasi: shablonlarda aria-expanded bor, boshqacha bo'lsa data-video-open. */
export const OPEN_BUTTON = '[data-video-open], button[aria-expanded="false"]';

interface Style {
  /** Google Fonts so'rovi (family=...) */
  fonts: string;
  /** Ismlar shrifti (CSS font-family, vazn va kursiv bilan) va o'lchami koeffitsienti */
  names: string;
  namesScale: number;
  /** "&" belgisi — ba'zi qo'lyozma shriftlarda yaroqsiz */
  amp: string;
  text: string;
  paper: string;
  title: string;
  soft: string;
  link: string;
}

export interface SiteScenario {
  /** Videoda to'xtaladigan bo'limlar; ko'rinmaydiganlari o'zi tashlab ketiladi */
  sections: string;
  /** Videoda ma'nosi yo'q narsalar: bosiladigan tugmalar, kundan-kunga eskiradigan sanoq */
  hide: string;
  /** Ko'rinmaydi, lekin joyi qoladi (olib tashlansa atrofdagi bezak matn ustiga chiqadigan joylar) */
  blank?: string;
  /** Barmoq bilan artiladigan joy (Osmon'dagi sana kartasi) */
  scratch?: string;
  /** Yakuniy kartadagi belgi: "video:" / "web:" fayli (assets.ts) yoki aylanuvchi plastinka */
  emblem: { src: string; width: number; enter: 'bloom' | 'drop' | 'rise' } | 'disc' | null;
  style: Style;
}

const SERIF = 'Cormorant+Garamond:ital,wght@0,500;0,600;1,500;1,600';
const ITALIC_AMP = 'font-family:"Cormorant Garamond",serif;font-style:italic;font-weight:500';

export const DEFAULT_SCENARIO: SiteScenario = {
  sections: 'main section, main footer',
  hide: '[role="timer"], .scroll-cue, .scroll-indicator, .map-links, .pill-row, .button-row',
  emblem: null,
  style: {
    fonts: SERIF,
    names: 'font-family:"Cormorant Garamond",serif;font-style:italic;font-weight:600',
    namesScale: 1.08,
    amp: ITALIC_AMP,
    text: '"Cormorant Garamond",serif',
    paper: '#f4eee3',
    title: '#3a2a22',
    soft: '#6d5d52',
    link: '#3a2a22',
  },
};

const scenario = (own: Omit<Partial<SiteScenario>, 'style'> & { style: Partial<Style> }): SiteScenario => ({
  ...DEFAULT_SCENARIO,
  ...own,
  hide: own.hide ? `${DEFAULT_SCENARIO.hide}, ${own.hide}` : DEFAULT_SCENARIO.hide,
  style: { ...DEFAULT_SCENARIO.style, ...own.style },
});

const SCENARIOS: Record<string, SiteScenario> = {
  bog: scenario({
    // Til tanlash, iqtiboslar, sanoq bo'limi, xarita tugmalari va "Batafsil"
    hide: '.tpl-bog [role="group"], .tpl-bog main > section.bg-cream.px-5, .tpl-bog main > section.bg-forest, .tpl-bog div:has(> button[aria-label^="Pastga"])',
    // Tugmalar ostidagi bo'shliq mashina rasmi uchun ham kerak
    blank: '.tpl-bog #event button',
    emblem: { src: 'web:/assets/couple.webp', width: 300, enter: 'rise' },
    style: {
      fonts: `Dancing+Script:wght@700&family=${SERIF}`,
      names: 'font-family:"Dancing Script",cursive;font-weight:700',
      namesScale: 1.05,
      paper: '#e4e6d2',
      title: '#30401c',
      soft: '#5d6a48',
      link: '#30401c',
    },
  }),
  anor: scenario({
    sections: 'main section, .anor-footer',
    hide: '.countdown-section',
    emblem: { src: 'web:/templates/anor/pomegranate.png', width: 380, enter: 'bloom' },
    style: {
      fonts: `Great+Vibes&family=${SERIF}`,
      names: 'font-family:"Great Vibes",cursive;font-weight:400',
      namesScale: 1.22,
      paper: '#5c1a22',
      title: '#f3dca4',
      soft: '#e6cfae',
      link: '#f3dca4',
    },
  }),
  atirgul: scenario({
    hide: '.countdown-card, .quotes',
    emblem: { src: 'video:atirgul-rose-mark.svg', width: 400, enter: 'bloom' },
    style: {
      fonts: `Parisienne&family=${SERIF}`,
      names: 'font-family:"Parisienne",cursive;font-weight:400',
      namesScale: 1.1,
      paper: '#f9dde5',
      title: '#a63c5a',
      soft: '#8d5565',
      link: '#a63c5a',
    },
  }),
  kuz: scenario({
    hide: '.countdown-card, .quotes',
    emblem: { src: 'video:kuz-leaf-cluster.svg', width: 460, enter: 'drop' },
    style: {
      fonts: 'Pinyon+Script&family=Playfair+Display:ital,wght@0,400;0,500;1,400',
      names: 'font-family:"Pinyon Script",cursive;font-weight:400',
      namesScale: 1.22,
      amp: 'font-family:"Playfair Display",serif;font-style:italic;font-weight:400;font-size:.7em',
      text: '"Playfair Display",serif',
      paper: '#f1dcb8',
      title: '#8c3c1c',
      soft: '#7d5334',
      link: '#8c3c1c',
    },
  }),
  osmon: scenario({
    scratch: '.scratch-canvas',
    emblem: { src: 'web:/templates/osmon/seal.webp', width: 330, enter: 'drop' },
    style: {
      fonts: `Imperial+Script&family=Rufina:wght@400;700&family=${SERIF}`,
      names: 'font-family:"Imperial Script",cursive;font-weight:400',
      namesScale: 1.32,
      text: '"Rufina",serif',
      paper: '#dceaf2',
      title: '#3f7d9d',
      soft: '#5d7380',
      link: '#3f6f88',
    },
  }),
  registon: scenario({
    hide: '.date-caption, .map, .date .outline-button, .gate-skip',
    emblem: { src: 'video:registon-pomegranate-sprig.svg', width: 420, enter: 'bloom' },
    style: {
      fonts: `Marcellus&family=${SERIF}`,
      text: '"Marcellus",serif',
      paper: '#ead9b8',
      title: '#2c4f7c',
      soft: '#5f5a5a',
      link: '#2c4f7c',
    },
  }),
  yasmin: scenario({
    sections: '.yr-page',
    hide: '.yr-countdown, .yr-scroll, .yr-venue .yr-buttons',
    emblem: 'disc',
    style: {
      fonts: 'Fraunces:ital,opsz,wght@0,9..144,300..700;1,9..144,300..700',
      names: 'font-family:Fraunces,serif;font-style:italic;font-weight:500',
      namesScale: 1,
      amp: '',
      text: 'Fraunces,"Playfair Display",Georgia,serif',
      paper: '#f6eddc',
      title: '#c2562b',
      soft: '#6b5040',
      link: '#24646b',
    },
  }),
};

export function scenarioFor(template: string): SiteScenario {
  return SCENARIOS[template] ?? DEFAULT_SCENARIO;
}

export interface ArtText {
  groomName: string;
  brideName: string;
  date: string;
  time: string;
  venueName: string;
  link: string;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

const GRAIN = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.42  0 0 0 0 0.3  0 0 0 0 0.18  0 0 0 0.1 0'/></filter><rect width='100%25' height='100%25' filter='url(%23n)'/></svg>")`;

const doc = (s: Style, css: string, body: string) => `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=${s.fonts}&display=block"><style>
*{box-sizing:border-box;margin:0}
body{width:1080px;height:1920px;overflow:hidden;font-family:${s.text}}
.names{${s.names};color:${s.title}}
.names i{${s.amp}}
[data-fit]{white-space:nowrap}${css}</style></head><body>${body}</body></html>`;

const namesHtml = (t: ArtText) => `${esc(uz(t.groomName))} <i>&amp;</i> ${esc(uz(t.brideName))}`;

function dateLine(text: ArtText): string {
  const d = dateParts(text.date);
  return [d && `${d.year}-yil ${d.day}-${MONTHS[d.month - 1]}`, text.time && `soat ${text.time}`].filter(Boolean).join(', ');
}

/** Ramka: qog'oz, ismlar va sana; sayt joyi shaffof teshik (video ostidan ko'rinadi). */
export function frameHtml(s: Style, text: ArtText): string {
  const b = SITE_BOX;
  const hole = `<svg xmlns='http://www.w3.org/2000/svg' width='1080' height='1920'><path fill-rule='evenodd' d='M0 0H1080V1920H0Z M${b.x + b.r} ${b.y}H${b.x + b.w - b.r}A${b.r} ${b.r} 0 0 1 ${b.x + b.w} ${b.y + b.r}V${b.y + b.h - b.r}A${b.r} ${b.r} 0 0 1 ${b.x + b.w - b.r} ${b.y + b.h}H${b.x + b.r}A${b.r} ${b.r} 0 0 1 ${b.x} ${b.y + b.h - b.r}V${b.y + b.r}A${b.r} ${b.r} 0 0 1 ${b.x + b.r} ${b.y}Z'/></svg>`;
  return doc(
    s,
    `body{background:transparent}
    .paper{position:absolute;inset:0;background:${s.paper} ${GRAIN};-webkit-mask:url("data:image/svg+xml;utf8,${hole}")}
    .shadow{position:absolute;left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px;border-radius:${b.r}px;box-shadow:0 40px 70px -34px rgba(58,36,24,.5),0 0 0 1.5px rgba(58,36,24,.12)}
    .head{position:absolute;left:70px;right:70px;top:0;height:${b.y}px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding-top:14px}
    .names{font-size:${Math.round(70 * s.namesScale)}px;line-height:1.1}
    .date{font-size:34px;line-height:1.2;color:${s.soft}}`,
    `<div class="paper"><div class="shadow"></div></div>
    <div class="head"><p class="names" data-fit>${namesHtml(text)}</p><p class="date" data-fit>${esc(dateLine(text))}</p></div>`
  );
}

/** Yakuniy karta kirish animatsiyasining uzunligi, s (shundan keyin oxirgi kadr turadi) */
export const END_ENTER = 2.6;

/**
 * Yakuniy karta. Belgi (emblem) va yozuvlar birin-ketin chiqadi; "disc" bo'lsa
 * plastinka ffmpeg'da alohida aylanadi, bu yerda faqat joyi (.hole) bor.
 */
export function endHtml(scene: SiteScenario, text: ArtText, emblemUri: string): string {
  const s = scene.style;
  const { emblem } = scene;
  const top =
    emblem === 'disc'
      ? '<div class="hole"></div>'
      : emblem && emblemUri
        ? `<img class="emblem ${emblem.enter}" style="width:${emblem.width}px" src="${emblemUri}" alt="">`
        : '';
  return doc(
    s,
    `body{background:${s.paper} ${GRAIN}}
    .e{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:30px;text-align:center;padding:0 80px}
    .hole{flex:none;width:${DISC_SIZE}px;height:${DISC_SIZE}px;margin-bottom:34px;border-radius:50%;box-shadow:0 34px 50px -26px rgba(30,15,5,.75)}
    .emblem{flex:none;max-height:520px;object-fit:contain;margin-bottom:26px}
    .e>p,.e>h2{max-width:100%}
    .names{font-size:${Math.round(96 * s.namesScale)}px;line-height:1.16}
    .when{font-size:42px;line-height:1.45;color:${s.soft}}
    .label{margin-top:56px;font-size:38px;color:${s.soft}}
    .link{font-weight:600;font-size:76px;line-height:1.15;color:${s.link}}
    @keyframes up{from{opacity:0;transform:translateY(34px)}}
    @keyframes bloom{from{opacity:0;transform:scale(.4) rotate(-24deg)}}
    @keyframes drop{0%{opacity:0;transform:translateY(-190px) rotate(16deg)}70%{opacity:1;transform:translateY(14px) rotate(-4deg)}}
    @keyframes rise{from{opacity:0;transform:translateY(120px)}}
    .bloom{animation:bloom 1.3s cubic-bezier(.2,.9,.3,1.15) .3s both}
    .drop{animation:drop 1.2s cubic-bezier(.3,.6,.3,1) .3s both}
    .rise{animation:rise 1.3s cubic-bezier(.2,.8,.2,1) .3s both}
    .up{animation:up .8s cubic-bezier(.2,.8,.2,1) var(--d) both}`,
    `<div class="e">${top}
    <h2 class="names up" style="--d:.8s" data-fit>${namesHtml(text)}</h2>
    <p class="when up" style="--d:1.1s">${esc(dateLine(text))}${text.venueName ? `<br>${esc(uz(text.venueName))}` : ''}</p>
    <p class="label up" style="--d:1.45s">To‘liq taklifnoma:</p>
    <p class="link up" style="--d:1.65s" data-fit>${esc(text.link)}</p></div>`
  );
}

export function discHtml(s: Style): string {
  return doc(
    s,
    `body{background:transparent}
    .d{position:absolute;left:0;top:0;width:${DISC_SIZE}px;height:${DISC_SIZE}px;border-radius:50%;background:repeating-radial-gradient(circle closest-side,#1d1815 0 2px,#120f0d 2px 5px);box-shadow:inset 0 0 0 4px #0b0908}
    .d span{position:absolute;inset:31%;border-radius:50%;background:${s.title}}
    .d b{position:absolute;left:50%;top:50%;width:14px;height:14px;margin:-7px;border-radius:50%;background:${s.paper}}
    .d i{position:absolute;left:50%;top:36%;width:14px;height:14px;margin-left:-7px;border-radius:50%;background:#f2cf76}`,
    `<div class="d"><span></span><b></b><i></i></div>`
  );
}

/** Bir qatorga sig'maydigan uzun ism yoki havolani kichraytiradi; .hole joyini qaytaradi. */
export const FIT_SCRIPT = `(async () => {
  await Promise.race([
    (async () => {
      const loaded = (l) => l.sheet ? Promise.resolve() : new Promise((ok, no) => { l.onload = ok; l.onerror = no; });
      // Tarmoq bir lahza uzilsa, butun video zaxira shriftda chiqib qolmasin
      for (const link of [...document.querySelectorAll('link')]) {
        let l = link;
        for (let i = 0; i < 3; i++) {
          if (await loaded(l).then(() => true, () => false)) break;
          const again = l.cloneNode();
          l.replaceWith(again);
          l = again;
        }
      }
      // fonts.ready shrift hali so'ralmagan bo'lsa darrov qaytadi — kerakli shriftlar aniq so'raladi
      await Promise.all([...document.querySelectorAll('p, h2, i')].map((el) =>
        document.fonts.load(getComputedStyle(el).font, el.textContent).catch(() => {})));
      await document.fonts.ready;
      await Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
    })(),
    new Promise((r) => setTimeout(r, 10000)),
  ]);
  for (const el of document.querySelectorAll('[data-fit]')) {
    const room = el.parentElement.clientWidth - parseFloat(getComputedStyle(el.parentElement).paddingLeft) * 2;
    let size = parseFloat(getComputedStyle(el).fontSize);
    while (el.scrollWidth > room && size > 20) { size -= 2; el.style.fontSize = size + 'px'; }
    if (el.scrollWidth > room) el.style.whiteSpace = 'normal';
  }
  const hole = document.querySelector('.hole');
  return hole ? { x: hole.offsetLeft, y: hole.offsetTop } : null;
})()`;
