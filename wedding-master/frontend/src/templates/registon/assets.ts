import { withBase } from "../../lib/base";
import type { TemplateSettingsMap } from "../../lib/templateSettings";

/*
 * "Registon" shablonining rasmlari. Hozircha vaqtinchalik SVG'lar turibdi —
 * AI'da chizilgan rasmlar kelganda faqat shu yerdagi yo'llar almashtiriladi.
 */
const DIR = "/templates/registon";

export const REGISTON_ART = {
  /** Darvoza ortidagi va birinchi ekrandagi manzara, 9:16 */
  scene: withBase(`${DIR}/scene.svg`),
  /** Ikki tavaqali darvoza, 9:16, o'rtasi bo'yicha simmetrik */
  doors: withBase(`${DIR}/doors.svg`),
  /** Anor shoxi — bo'lim ajratgichi, keng */
  garland: withBase(`${DIR}/garland.svg`),
  /** Maktub qog'ozi (chetlari gulli). null — CSS ramka va burchak naqshlari */
  paper: null as string | null,
};

/** Namuna rasmlar — Osmon shablonidagi Pexels suratlari (tijoriy foydalanish bepul). */
const SAMPLE = "/templates/osmon";
const SAMPLES = {
  couple: `${SAMPLE}/couple.jpg`,
  gallery: [1, 2, 3, 4].map((n) => `${SAMPLE}/gallery-${n}.jpg`),
};

export interface RegistonPhotos {
  /** Peshtoq shaklidagi rasm; bo'sh — ko'rsatilmaydi */
  arch: string;
  venue: string;
  gallery: string[];
}

/**
 * Egasi hech qanday rasm yuklamagan bo'lsa — namuna rasmlar. Biror rasm yuklangan
 * bo'lsa, begona juftlik suratlari aralashmasligi uchun faqat egasiniki.
 */
export function resolveRegistonPhotos(
  couple: string,
  cover: string,
  venue: string,
  gallery: string[],
  settings: TemplateSettingsMap
): RegistonPhotos {
  if (!couple && !cover && gallery.length === 0) {
    const custom = settings.registon?.photos ?? {};
    return {
      arch: custom.couple || SAMPLES.couple,
      venue,
      gallery: custom.gallery?.length ? custom.gallery : SAMPLES.gallery,
    };
  }
  return { arch: couple || cover, venue, gallery };
}
