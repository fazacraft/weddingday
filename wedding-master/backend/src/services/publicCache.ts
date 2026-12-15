/*
 * Mehmonlarga ochiq ma'lumotlarning xotira keshi: nashr qilingan taklifnoma,
 * uning tilaklari, "Namunalar" ro'yxati, musiqa ro'yxati.
 *
 * Baza serverdan uzoqda (har so'rov ~270 ms), shuning uchun:
 *  - yozuv bir necha soat saqlanadi — har bir o'zgarish model hook'lari orqali
 *    keshni darhol tozalaydi (Invitation, Wish, Track), muddat faqat ehtiyot uchun;
 *  - 1 daqiqadan eski yozuv darhol beriladi va orqada yangilanadi — mehmon
 *    bazani kutmaydi;
 *  - bir vaqtda kelgan so'rovlar bazaga bitta so'rov bilan boradi;
 *  - o'qish paytida tozalash bo'lsa, eski natija keshga qaytib yozilmaydi.
 *
 * Bu modul hech narsani import qilmaydi — modellar ham uni import qiladi.
 */

/** Shundan keyin yozuv orqada yangilanadi (so'rov kutmaydi) */
const FRESH_MS = 60_000;
const MISS_FRESH_MS = 10_000;
/** Shundan eski yozuv umuman berilmaydi */
const MAX_AGE_MS = 6 * 60 * 60_000;
const MISS_MAX_AGE_MS = 10 * 60_000;
const MAX_ENTRIES = 2000;

interface Entry {
  value: unknown;
  at: number;
  /** markStale: beriladi, lekin darhol orqada yangilanadi */
  stale?: boolean;
}

const entries = new Map<string, Entry>();
const inflight = new Map<string, Promise<unknown>>();
/** Kalit tozalangan sari oshadi — boshlangan o'qish eskirganini bilish uchun */
const versions = new Map<string, number>();
let epoch = 0;

function store(key: string, value: unknown): void {
  entries.delete(key);
  if (entries.size >= MAX_ENTRIES) {
    // Eng eskisi (Map qo'shilish tartibini saqlaydi)
    const oldest = entries.keys().next().value;
    if (oldest !== undefined) entries.delete(oldest);
  }
  entries.set(key, { value, at: Date.now() });
}

function load<T>(key: string, loader: () => Promise<T>): Promise<T> {
  const running = inflight.get(key);
  if (running) return running as Promise<T>;
  const version = versions.get(key) ?? 0;
  const startEpoch = epoch;
  const promise = loader()
    .then((value) => {
      if ((versions.get(key) ?? 0) === version && epoch === startEpoch) store(key, value);
      return value;
    })
    .finally(() => {
      if (inflight.get(key) === promise) inflight.delete(key);
    });
  inflight.set(key, promise);
  return promise;
}

/**
 * Keshdan qiymat; yo'q bo'lsa `loader` bilan oladi. null ham keshlanadi
 * ("bunday taklifnoma yo'q"), lekin qisqaroq.
 */
export async function cached<T>(key: string, loader: () => Promise<T>): Promise<T> {
  const entry = entries.get(key);
  if (entry) {
    const age = Date.now() - entry.at;
    const miss = entry.value === null;
    if (age < (miss ? MISS_MAX_AGE_MS : MAX_AGE_MS)) {
      if (entry.stale || age > (miss ? MISS_FRESH_MS : FRESH_MS)) {
        load(key, loader).catch((err: Error) => console.warn(`cache refresh ${key}:`, err.message));
      }
      return entry.value as T;
    }
    entries.delete(key);
  }
  return load(key, loader);
}

/** Bazaga bormasdan: keshda bo'lsa qiymat, bo'lmasa undefined. */
export function peekCached<T>(key: string): T | undefined {
  const entry = entries.get(key);
  if (!entry || Date.now() - entry.at >= MAX_AGE_MS) return undefined;
  return entry.value as T;
}

/** Darhol o'chiradi — keyingi so'rov yangi ma'lumotni kutadi. */
export function invalidate(...keys: (string | undefined | null)[]): void {
  for (const key of keys) {
    if (!key) continue;
    entries.delete(key);
    inflight.delete(key);
    versions.set(key, (versions.get(key) ?? 0) + 1);
  }
}

export function invalidatePrefix(prefix: string): void {
  const keys = new Set([...entries.keys(), ...inflight.keys()].filter((key) => key.startsWith(prefix)));
  invalidate(...keys);
}

/**
 * Eskirgan deb belgilaydi: keyingi so'rov eski qiymatni oladi va u orqada
 * yangilanadi. Bir necha soniya eskirish zarar qilmaydigan ro'yxatlar uchun.
 */
export function markStale(key: string): void {
  const entry = entries.get(key);
  if (entry) entry.stale = true;
  inflight.delete(key);
  versions.set(key, (versions.get(key) ?? 0) + 1);
}

export function invalidateAll(): void {
  epoch++;
  entries.clear();
  inflight.clear();
}

/* Kalitlar */
export const invitationKey = (slug: string) => `inv:${slug.toLowerCase()}`;
export const wishesKey = (invitationId: string) => `wishes:${invitationId}`;
export const SHOWCASE_KEY = 'showcase';
export const MUSIC_KEY = 'music';

export function invalidatePublic(...slugs: (string | undefined | null)[]): void {
  invalidate(...slugs.map((slug) => (slug ? invitationKey(slug) : null)));
}

export function invalidateShowcase(): void {
  markStale(SHOWCASE_KEY);
}
