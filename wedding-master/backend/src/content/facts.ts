import { SELECTABLE_TEMPLATE_KEYS } from '../models/Invitation';
import {
  formatSum,
  PARTNER_DEFAULT_COMMISSION,
  PARTNER_DEFAULT_DISCOUNT,
  PAYMENT_AMOUNT,
  TG_CHANNEL,
  TRIAL_DEVICE_LIMIT,
} from '../services/business';
import { PAYMENT_CONTACT, PAYMENT_PRICE } from '../services/telegram';
import { TEMPLATE_NAMES } from '../services/templateNames';

/*
 * Matnlarda tilga olinadigan raqam va nomlar — qo'lda yozilmaydi, biznes
 * qoidalaridan olinadi. Narx yoki hamkorlik shartlari o'zgarsa, sahifalar
 * o'zi yangilanadi.
 */

export { formatSum, PAYMENT_PRICE, TRIAL_DEVICE_LIMIT, TG_CHANNEL, PAYMENT_CONTACT };

/** Yordam boti (bildirishnomalar, savollar). */
export const SUPPORT_BOT = (process.env.TG_BOT_USERNAME || 'belugayordam_bot').replace(/^@/, '');

export const PARTNER_DISCOUNT = formatSum(PARTNER_DEFAULT_DISCOUNT);
export const PARTNER_COMMISSION = formatSum(PARTNER_DEFAULT_COMMISSION);
/** Promo-kod bilan mijoz to'laydigan summa */
export const PARTNER_PRICE = formatSum(PAYMENT_AMOUNT - PARTNER_DEFAULT_DISCOUNT);
/** n ta to'langan taklifnoma uchun hamkor oladigan summa */
export const partnerEarnings = (n: number) => formatSum(n * PARTNER_DEFAULT_COMMISSION);
/** n ta mijoz jami tejaydigan summa */
export const partnerSavings = (n: number) => formatSum(n * PARTNER_DEFAULT_DISCOUNT);

/** "Bog', Anor, Atirgul va Osmon" */
export function templateNamesText(): string {
  const names = SELECTABLE_TEMPLATE_KEYS.map((key) => TEMPLATE_NAMES[key]);
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} va ${names[names.length - 1]}` : names.join('');
}

export const templateCount = () => SELECTABLE_TEMPLATE_KEYS.length;

export const tg = (user: string) => `[@${user}](https://t.me/${user})`;

/** Builder'dagi tayyor tadbir nomlari (pages/builder/steps.tsx → EVENT_TITLES) */
export const EVENT_TITLES = ["Nikoh to'yi", "Fotiha to'yi", 'Kelin salom', 'Qiz bazmi', "Sunnat to'yi"];
