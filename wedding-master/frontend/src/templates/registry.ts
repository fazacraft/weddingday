import type { ComponentType, LazyExoticComponent } from "react";
import type { InvitationData, TemplateKey } from "../types/invitation";
import { withBase } from "../lib/base";
import { lazyPage } from "../lib/lazyPage";

export interface TemplateMeta {
  key: TemplateKey;
  name: string;
  tagline: string;
  description: string;
  /** Kartochka va tanlash tugmalari uchun asosiy ranglar */
  palette: [string, string, string];
  defaultMusic: string;
  /** Namuna sahifasida umumiy demo ma'lumotlar ustidan yoziladigan maydonlar */
  demo?: Partial<InvitationData>;
  /**
   * Yangi taklifnomalar uchun tanlab bo'lmaydi (landing, wizard, namuna sahifasida
   * yo'q), lekin shu shablondagi mavjud taklifnomalar avvalgidek ishlaydi.
   */
  hidden?: boolean;
  /**
   * Tayyorlanmoqda: hidden kabi hech qayerda ro'yxatda yo'q, lekin namunasini
   * to'g'ridan-to'g'ri /shablonlar/<key> havolasi orqali ko'rish mumkin.
   */
  wip?: boolean;
  Component: LazyExoticComponent<ComponentType>;
}

export const TEMPLATES: Record<TemplateKey, TemplateMeta> = {
  bog: {
    key: "bog",
    name: "Bog'",
    tagline: "Yashil arka, kaptarlar va gul yaproqlari",
    description:
      "Musiqali kirish ekrani, parallaks arka, uchib yurgan kaptarlar va real vaqtdagi tilaklar devori. Lotin va kirill yozuvida.",
    palette: ["#f0ece3", "#30401c", "#e8c4c0"],
    defaultMusic: withBase("/leberch-invitation-wedding-375839.mp3"),
    Component: lazyPage(() => import("./bog/BogTemplate")),
  },
  anor: {
    key: "anor",
    name: "Anor",
    tagline: "Muhrlangan konvert, karnaylar va anor novdalari",
    description:
      "Mehmon avval qizil muhrli konvertni ochadi. Milliy naqshli hoshiya, karnay-surnay, kalendar va qog'oz kartalar.",
    palette: ["#faf5ea", "#6e2323", "#c9a227"],
    defaultMusic: withBase("/templates/anor/music.mp3"),
    Component: lazyPage(() => import("./anor/AnorTemplate")),
  },
  atirgul: {
    key: "atirgul",
    name: "Atirgul",
    tagline: "Oq-pushti konvert, atirgul novdalari va yaproqlar",
    description:
      "Pushti muhrli oq konvert ichidan maktub ko'tariladi. Arka shaklidagi rasm, tushayotgan atirgul yaproqlari, yurakli kalendar va gulli dastur.",
    palette: ["#fff5f7", "#f2a9b9", "#b84a68"],
    defaultMusic: withBase("/leberch-invitation-wedding-375839.mp3"),
    Component: lazyPage(() => import("./atirgul/AtirgulTemplate")),
  },
  kuz: {
    key: "kuz",
    name: "Oltin kuz",
    tagline: "Kanop ip bilan bog'langan kraft karta va kuz barglari",
    description:
      "Mehmon muhrni bosadi — ip yechilib, kraft karta ikki tomonga ochiladi va ichidan barglar uchib chiqadi. Aylanib tushayotgan chinor barglari, gulchambarli oval rasm, chinor bargli kalendar va eman yong'oqli dastur.",
    palette: ["#fbf4e8", "#e2a23a", "#bb5226"],
    defaultMusic: withBase("/leberch-invitation-wedding-375839.mp3"),
    // Kuz shabloni namunasi kuz sanasida ko'rsatiladi ("oltin kuz faslida" belgisi chiqadi)
    demo: { date: "2027-10-16" },
    // 2026-10-23 dan yangi taklifnomalar uchun yopilgan; mavjudlari (masalan, /somsa) ishlayveradi
    hidden: true,
    Component: lazyPage(() => import("./kuz/KuzTemplate")),
  },
  osmon: {
    key: "osmon",
    name: "Osmon",
    tagline: "Oltin muhrli qog'oz konvert, bulutlar va moviy ranglar",
    description:
      "Butun ekranni egallagan qog'oz konvert oltin muhr bilan ochiladi. Rasmli hero, qo'lda chizilgan yurak va bulutlar, mehmon barmog'i bilan artib ochadigan sana kartasi.",
    palette: ["#fffdfb", "#64a0bd", "#c8aa78"],
    // "Seni osmonimga olib ketaman" — qisqa qism, shablonda takrorlanib chalinadi
    defaultMusic: withBase("/templates/osmon/music.mp3"),
    Component: lazyPage(() => import("./osmon/OsmonTemplate")),
  },
  registon: {
    key: "registon",
    name: "Registon",
    tagline: "O'yma darvoza, Registon manzarasi va anor bog'i",
    description:
      "Mehmon o'yma naqshli yog'och darvozani ochadi — ortidan Registon manzarasi chiqadi. Firuza koshinli sanoq, peshtoq shaklidagi rasm, sahifaning o'zidagi xarita va anor shoxlari.",
    palette: ["#f8f1e4", "#2c4f7c", "#c39a52"],
    defaultMusic: withBase("/leberch-invitation-wedding-375839.mp3"),
    // Namunada sahifaning o'zidagi xarita ham ko'rinsin (Toshkent markazi)
    demo: { yandexMapUrl: "https://yandex.uz/maps/?ll=69.279737%2C41.311151&z=16&pt=69.279737%2C41.311151" },
    // Rasmlari hali vaqtinchalik — tayyor bo'lguncha yangi taklifnomalar uchun yopiq
    hidden: true,
    wip: true,
    Component: lazyPage(() => import("./registon/RegistonTemplate")),
  },
  yasmin: {
    key: "yasmin",
    name: "Yasmin",
    tagline: "Vinil plastinka, Bayrut yozi va yasmin gullari",
    description:
      "Mehmon g'ilofdagi plastinkani bosadi — u patefonga tushadi, igna tegishi bilan musiqa boshlanadi. Uch arkali deraza ortidagi dengiz, chipta ko'rinishidagi sana va plastinka orqasidagi treklar ro'yxatidek to'y dasturi.",
    palette: ["#f6eddc", "#c2562b", "#24646b"],
    // Georgette Sayegh — "Ya Nassini"; boshida 0.9 s sukunat: qo'shiq igna plastinkaga tushganda boshlanadi
    defaultMusic: withBase("/templates/yasmin/music.mp3"),
    // Namunada rasm qayerga tushishi ko'rinsin: deraza ichida juftlik, pastda maskan va galereya
    demo: {
      couplePhoto: "/templates/osmon/couple.jpg",
      venuePhoto: "/templates/osmon/venue.jpg",
      gallery: [1, 2, 3, 4].map((n) => `/templates/osmon/gallery-${n}.jpg`),
    },
    Component: lazyPage(() => import("./yasmin/YasminTemplate")),
  },
};

/** Yangi taklifnoma uchun tanlash mumkin bo'lgan shablonlar (yashirinlarisiz). */
export const TEMPLATE_LIST = Object.values(TEMPLATES).filter((tpl) => !tpl.hidden);

export function isTemplateKey(value: unknown): value is TemplateKey {
  return typeof value === "string" && value in TEMPLATES;
}

/** Namunasini ko'rsa bo'ladigan shablon: tanlanadiganlar va tayyorlanayotganlar (wip). */
export function isPreviewableTemplate(value: unknown): value is TemplateKey {
  return isTemplateKey(value) && (!TEMPLATES[value].hidden || Boolean(TEMPLATES[value].wip));
}

/** Mavjud va yashirilmagan shablon — yangi taklifnoma va namuna sahifasi uchun. */
export function isSelectableTemplate(value: unknown): value is TemplateKey {
  return isTemplateKey(value) && !TEMPLATES[value].hidden;
}
