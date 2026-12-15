/**
 * Biznes qoidalari bitta joyda: narx, sinov havolasi, hamkorlik dasturi va
 * Telegram kanal. Frontend'dagi lib/site.ts dagi qiymatlar bilan bir xil turishi
 * kerak (u yerda ham shu nomlar bilan).
 */
import { PAYMENT_PRICE } from './telegram';

/** "39 000 so'm" → 39000. Env'da faqat matn berilgan — raqamini shundan olamiz. */
export const PAYMENT_AMOUNT = Number(PAYMENT_PRICE.replace(/\D/g, '')) || 39000;

/** "34000" → "34 000 so'm" */
export function formatSum(amount: number): string {
  return `${String(Math.max(0, Math.round(amount))).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} so'm`;
}

/** To'lanadigan summa: hamkor kodi qo'llangan bo'lsa chegirma bilan. */
export function amountDue(inv: { partnerDiscount?: number }): number {
  return Math.max(0, PAYMENT_AMOUNT - (inv.partnerDiscount ?? 0));
}

/**
 * To'lanmagan taklifnoma havolasi shuncha qurilmada (brauzerda) ochiladi.
 * Egasi va admin hisobga kirmaydi; bir marta ochgan mehmon qayta ochaveradi.
 */
export const TRIAL_DEVICE_LIMIT = Math.max(1, Number(process.env.TRIAL_DEVICE_LIMIT) || 10);

/** Hamkorlik: yangi hamkor uchun standart shartlar (admin har biriga alohida o'zgartira oladi). */
export const PARTNER_DEFAULT_DISCOUNT = Number(process.env.PARTNER_DISCOUNT) || 5000;
export const PARTNER_DEFAULT_COMMISSION = Number(process.env.PARTNER_COMMISSION) || 10000;

/** Ochiq Telegram kanal (yangiliklar, namunalar). */
export const TG_CHANNEL = (process.env.TG_CHANNEL ?? 'uzbeluga').replace(/^@/, '');
