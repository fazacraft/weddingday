import { toLatin } from "./transliterate";
import { BASE } from "./base";

export const SITE_NAME = import.meta.env.VITE_SITE_NAME || "Beluga";
export const SITE_DOMAIN = import.meta.env.VITE_SITE_DOMAIN || "beluga.uz";

/** To'lov va tasdiq Telegram orqali: karta raqami botda, chek botga yoki admin'ga yuboriladi. */
export const SUPPORT_BOT = import.meta.env.VITE_SUPPORT_BOT || "belugayordam_bot";
export const PAYMENT_CONTACT = import.meta.env.VITE_PAYMENT_CONTACT || "belugadotenv";
export const PAYMENT_PRICE = import.meta.env.VITE_PAYMENT_PRICE || "39 000 so'm";

/** Ochiq Telegram kanal (backend services/business.ts → TG_CHANNEL bilan bir xil). */
export const TG_CHANNEL = import.meta.env.VITE_TG_CHANNEL || "uzbeluga";

/** To'lanmagan taklifnoma havolasi shuncha qurilmada ochiladi (backend TRIAL_DEVICE_LIMIT). */
export const TRIAL_DEVICE_LIMIT = Number(import.meta.env.VITE_TRIAL_DEVICE_LIMIT) || 10;

/** Hamkorlik dasturining standart shartlari, so'mda (backend PARTNER_DEFAULT_*). */
export const PARTNER_DISCOUNT = Number(import.meta.env.VITE_PARTNER_DISCOUNT) || 5000;
export const PARTNER_COMMISSION = Number(import.meta.env.VITE_PARTNER_COMMISSION) || 10000;

/** 34000 → "34 000 so'm" */
export function formatSum(amount: number): string {
  return `${String(Math.max(0, Math.round(amount))).replace(/\B(?=(\d{3})+(?!\d))/g, " ")} so'm`;
}

/** Mehmonlarga yuboriladigan to'liq havola (joriy origin bo'yicha — lokalda ham ishlaydi). */
export function inviteUrl(slug: string): string {
  return `${window.location.origin}${BASE}${slug}`;
}

/** Ko'rsatish uchun qisqa havola: "beluga.uz/feruz-dilfuza" yoki "localhost:5173/...". */
export function inviteLabel(slug: string): string {
  return `${window.location.host}${BASE}${slug}`;
}

export const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{1,58}[a-z0-9])$/;

/** Ismlardan URL uchun qisqa manzil: "Feruz", "Dilfuza" → "feruz-dilfuza". */
export function slugify(...parts: string[]): string {
  return parts
    .map((p) =>
      toLatin(p)
        .toLowerCase()
        .replace(/[ʻʼ'`’‘]/g, "")
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
    )
    .filter(Boolean)
    .join("-")
    .slice(0, 60)
    .replace(/-+$/g, "");
}
