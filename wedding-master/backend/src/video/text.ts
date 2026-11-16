/* Videodagi o'zbekcha matnlar: sana nomlari va tipografik apostroflar. */

export const MONTHS = [
  'yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun',
  'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr',
];

/** Date.getUTCDay() tartibida (0 — yakshanba). */
export const WEEKDAYS = ['yakshanba', 'dushanba', 'seshanba', 'chorshanba', 'payshanba', 'juma', 'shanba'];

/** Kalendar ustunlari — hafta dushanbadan boshlanadi. */
export const WEEKDAY_SHORT = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya'];

/**
 * Klaviaturadagi ' va ` belgilarini chiroyli apostrofga almashtiradi:
 * o‘ va g‘ harflaridan keyin ‘ (U+2018), qolgan joyda tutuq belgisi ’ (U+2019).
 */
export function uz(text: string): string {
  return text
    .replace(/([oOgG])['`ʻʼ‘’]/g, '$1‘')
    .replace(/['`ʻʼ]/g, '’')
    .replace(/\s+/g, ' ')
    .trim();
}

export function uzUpper(text: string): string {
  return uz(text).toUpperCase();
}

export interface DateParts {
  day: number;
  month: number; // 1–12
  year: number;
  weekday: number; // 0 — yakshanba
}

export function dateParts(date: string): DateParts | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!m) return null;
  const [year, month, day] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return { day, month, year, weekday };
}

/** Taklifnoma matnini paragraflarga bo'ladi (bo'sh qatorlar tashlanadi). */
export function paragraphs(text: string): string[] {
  return text
    .split(/\n\s*\n|\r\n\s*\r\n/)
    .map((p) => uz(p))
    .filter(Boolean);
}
