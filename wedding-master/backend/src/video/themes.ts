/*
 * Har bir shablonning video uslubi: shriftlar, ranglar, rasm ramkasi va bezaklar.
 * Bezaklar shablonlarning o'zidan olingan: SVG'lar frontend'dagi ornaments.tsx
 * komponentlaridan eksport qilingan (backend/assets/video), rasmlar esa
 * frontend/public'dagi shablon fayllari.
 */

export type FrameShape = 'arch' | 'pointed' | 'oval' | 'full';
export type Particles = 'petals' | 'leaves' | 'sparkles' | 'clouds' | 'birds';
export type CalendarMark = 'circle' | 'heart' | 'star' | 'leaf';

/**
 * Rasm manbai: "video:<nom>" — backend/assets/video, "web:<yo'l>" — frontend
 * public papkasi. color — SVG'dagi currentColor o'rniga.
 */
export interface AssetSpec {
  src: string;
  width: number;
  color?: string;
}

export interface Theme {
  fonts: {
    /** Ismlar shrifti (to'liq CSS font qatori, o'lchamsiz: "700 {size}px ...") */
    names: string;
    /** Ismlar o'lchami koeffitsienti — skript shriftlarining ko'rinadigan bo'yi har xil */
    namesScale: number;
    serif: string;
    serifItalic: string;
    caps: string;
    /** "&" — skript shriftlarida ba'zan yaroqsiz, shuning uchun alohida */
    amp: string;
  };
  colors: {
    names: string;
    ink: string;
    soft: string;
    accent: string;
    line: string;
    card: string;
    cardInk: string;
    cardSoft: string;
    cardLine: string;
    pill: string;
    pillText: string;
    mark: string;
    markText: string;
  };
  frame: { shape: FrameShape; border: string; outer: string };
  calendarMark: CalendarMark;
  particles: Particles;
  /** Rasm yuklanmaganda birinchi sahnadagi bezak: "art" — ramka ichidagi rasm, "emblem" — markazdagi belgi */
  fallback: { kind: 'art' | 'emblem'; asset: string };
  assets: Record<string, AssetSpec>;
}

const serif = (family: string) => ({
  serif: `500 {size}px "${family}"`,
  serifItalic: `italic 500 {size}px "${family}"`,
});

export const THEMES: Record<string, Theme> = {
  bog: {
    fonts: {
      names: '700 {size}px "Dancing Script"',
      namesScale: 1,
      ...serif('Cormorant Garamond'),
      caps: '600 {size}px "Cormorant Garamond"',
      amp: 'italic 500 {size}px "Cormorant Garamond"',
    },
    colors: {
      names: '#30401c',
      ink: '#30401c',
      soft: 'rgba(48, 64, 28, 0.72)',
      accent: '#7f8f5a',
      line: 'rgba(48, 64, 28, 0.35)',
      card: '#fbf8f2',
      cardInk: '#30401c',
      cardSoft: 'rgba(48, 64, 28, 0.78)',
      cardLine: 'rgba(48, 64, 28, 0.25)',
      pill: '#30401c',
      pillText: '#f4efe4',
      mark: '#30401c',
      markText: '#f4efe4',
    },
    frame: { shape: 'arch', border: 'rgba(48, 64, 28, 0.55)', outer: 'rgba(48, 64, 28, 0.22)' },
    calendarMark: 'circle',
    particles: 'petals',
    fallback: { kind: 'art', asset: 'couple' },
    assets: {
      arc: { src: 'web:/assets/arc.webp', width: 1300 },
      couple: { src: 'web:/assets/couple.webp', width: 760 },
    },
  },

  anor: {
    fonts: {
      names: '400 {size}px "Great Vibes"',
      namesScale: 1.12,
      ...serif('Cormorant Garamond'),
      caps: '600 {size}px "Cormorant Garamond"',
      amp: 'italic 500 {size}px "Cormorant Garamond"',
    },
    colors: {
      names: '#f3dca4',
      ink: '#f8ecd4',
      soft: 'rgba(248, 236, 212, 0.78)',
      accent: '#d4ae4f',
      line: 'rgba(212, 174, 79, 0.55)',
      card: '#faf3e3',
      cardInk: '#6e2323',
      cardSoft: 'rgba(78, 28, 28, 0.82)',
      cardLine: 'rgba(110, 35, 35, 0.28)',
      pill: '#d4ae4f',
      pillText: '#3c0d1b',
      mark: '#d4ae4f',
      markText: '#3c0d1b',
    },
    frame: { shape: 'oval', border: '#d4ae4f', outer: 'rgba(212, 174, 79, 0.45)' },
    calendarMark: 'circle',
    particles: 'sparkles',
    fallback: { kind: 'emblem', asset: 'pomegranate' },
    assets: {
      band: { src: 'web:/templates/anor/border-ornament.webp', width: 1080 },
      vine: { src: 'web:/templates/anor/pomegranate-vine.svg', width: 420 },
      pomegranate: { src: 'web:/templates/anor/pomegranate.png', width: 720 },
      flower: { src: 'web:/templates/anor/flower.png', width: 300 },
      karnay: { src: 'web:/templates/anor/karnay.png', width: 520 },
    },
  },

  atirgul: {
    fonts: {
      names: '400 {size}px "Parisienne"',
      namesScale: 1,
      ...serif('Cormorant Garamond'),
      caps: '600 {size}px "Cormorant Garamond"',
      amp: 'italic 500 {size}px "Cormorant Garamond"',
    },
    colors: {
      names: '#a63c5a',
      ink: '#9c3555',
      soft: 'rgba(122, 44, 70, 0.75)',
      accent: '#d98ba0',
      line: 'rgba(184, 74, 104, 0.35)',
      card: '#fffafb',
      cardInk: '#a63c5a',
      cardSoft: 'rgba(110, 40, 64, 0.8)',
      cardLine: 'rgba(184, 74, 104, 0.25)',
      pill: '#b84a68',
      pillText: '#fff5f7',
      mark: '#e98aa2',
      markText: '#ffffff',
    },
    frame: { shape: 'arch', border: '#ffffff', outer: 'rgba(184, 74, 104, 0.4)' },
    calendarMark: 'heart',
    particles: 'petals',
    fallback: { kind: 'emblem', asset: 'roseMark' },
    assets: {
      branch: { src: 'video:atirgul-rose-branch.svg', width: 300 },
      cluster: { src: 'video:atirgul-rose-cluster.svg', width: 380 },
      garland: { src: 'video:atirgul-rose-garland.svg', width: 640 },
      roseMark: { src: 'video:atirgul-rose-mark.svg', width: 520 },
    },
  },

  kuz: {
    fonts: {
      names: '400 {size}px "Pinyon Script"',
      namesScale: 1.05,
      serif: '400 {size}px "Playfair Display"',
      serifItalic: 'italic 400 {size}px "Playfair Display"',
      caps: '500 {size}px "Playfair Display"',
      // Pinyon Script'ning "&" belgisi yaroqsiz
      amp: 'italic 400 {size}px "Playfair Display"',
    },
    colors: {
      names: '#8c3c1c',
      ink: '#7a2a1a',
      soft: 'rgba(110, 40, 20, 0.78)',
      accent: '#c0662c',
      line: 'rgba(140, 60, 28, 0.35)',
      card: '#fdf6ea',
      cardInk: '#8c3c1c',
      cardSoft: 'rgba(100, 40, 18, 0.8)',
      cardLine: 'rgba(140, 60, 28, 0.25)',
      pill: '#8c3c1c',
      pillText: '#fff3e2',
      mark: '#bb5226',
      markText: '#fff3e2',
    },
    frame: { shape: 'oval', border: '#fff3dc', outer: 'rgba(140, 60, 28, 0.35)' },
    calendarMark: 'leaf',
    particles: 'leaves',
    fallback: { kind: 'emblem', asset: 'cluster' },
    assets: {
      wreath: { src: 'video:kuz-wreath.svg', width: 940 },
      garland: { src: 'video:kuz-garland.svg', width: 700 },
      sprig: { src: 'video:kuz-corner-sprig.svg', width: 300 },
      cluster: { src: 'video:kuz-leaf-cluster.svg', width: 520 },
      leaf1: { src: 'video:kuz-leaf-maple-rust.svg', width: 90 },
      leaf2: { src: 'video:kuz-leaf-maple-amber.svg', width: 90 },
      leaf3: { src: 'video:kuz-leaf-maple-crimson.svg', width: 90 },
      leaf4: { src: 'video:kuz-leaf-oak-olive.svg', width: 70 },
      leaf5: { src: 'video:kuz-leaf-oak-pumpkin.svg', width: 70 },
      leaf6: { src: 'video:kuz-leaf-birch-gold.svg', width: 50 },
    },
  },

  osmon: {
    fonts: {
      names: '400 {size}px "Imperial Script"',
      namesScale: 1.08,
      serif: '400 {size}px "Rufina"',
      serifItalic: '400 {size}px "Rufina"',
      caps: '400 {size}px "Rufina"',
      amp: 'italic 500 {size}px "Cormorant Garamond"',
    },
    colors: {
      names: '#5d97b5',
      ink: '#3f6f88',
      soft: 'rgba(90, 84, 78, 0.85)',
      accent: '#c8aa78',
      line: 'rgba(200, 170, 120, 0.6)',
      card: '#fffdfb',
      cardInk: '#3f6f88',
      cardSoft: 'rgba(80, 74, 68, 0.88)',
      cardLine: 'rgba(200, 170, 120, 0.55)',
      pill: '#5d97b5',
      pillText: '#ffffff',
      mark: '#64a0bd',
      markText: '#ffffff',
    },
    frame: { shape: 'full', border: '#ffffff', outer: 'rgba(200, 170, 120, 0.5)' },
    calendarMark: 'heart',
    particles: 'clouds',
    fallback: { kind: 'art', asset: 'sky' },
    assets: {
      seal: { src: 'web:/templates/osmon/seal.webp', width: 230 },
      cloud: { src: 'video:osmon-cloud.svg', width: 520 },
    },
  },

  registon: {
    fonts: {
      names: 'italic 600 {size}px "Cormorant Garamond"',
      namesScale: 0.86,
      ...serif('Cormorant Garamond'),
      caps: '400 {size}px "Marcellus"',
      amp: 'italic 500 {size}px "Cormorant Garamond"',
    },
    colors: {
      names: '#2c4f7c',
      ink: '#2c4f7c',
      soft: 'rgba(59, 58, 69, 0.8)',
      accent: '#c39a52',
      line: 'rgba(195, 154, 82, 0.6)',
      card: '#fffaf1',
      cardInk: '#2c4f7c',
      cardSoft: 'rgba(59, 58, 69, 0.85)',
      cardLine: 'rgba(195, 154, 82, 0.5)',
      pill: '#2c4f7c',
      pillText: '#f8f1e4',
      mark: '#3f8f97',
      markText: '#ffffff',
    },
    frame: { shape: 'pointed', border: '#c39a52', outer: 'rgba(63, 143, 151, 0.55)' },
    calendarMark: 'star',
    particles: 'birds',
    fallback: { kind: 'art', asset: 'scene' },
    assets: {
      scene: { src: 'web:/templates/registon/scene.svg', width: 800 },
      band: { src: 'video:registon-tile-band.svg', width: 1080 },
      star: { src: 'video:registon-star.svg', width: 120, color: '#c39a52' },
      sprig: { src: 'video:registon-pomegranate-sprig.svg', width: 260 },
    },
  },
};

export function themeFor(template: string): Theme {
  return THEMES[template] ?? THEMES.bog;
}
