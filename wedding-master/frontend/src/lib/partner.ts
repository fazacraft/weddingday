/*
 * Hamkorlik dasturi: hamkor havolasi beluga.uz/?hamkor=KOD (istalgan sahifada).
 * Kod 30 kun eslab qolinadi va yangi taklifnoma yaratilganda yuboriladi —
 * mijoz chegirma oladi, hamkorga ulush yoziladi. Mijoz kodni kabinetdagi
 * to'lov blokida "promo-kod" sifatida qo'lda ham kiritishi mumkin.
 */
const KEY = "fz-partner";
const TTL_MS = 30 * 24 * 3_600_000;
const CODE_RE = /^[A-Z0-9]{3,20}$/;

export function normalizePartnerCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, "");
}

/** Ilova ishga tushganda: manzilda ?hamkor= bo'lsa eslab qoladi va manzildan olib tashlaydi. */
export function capturePartnerFromUrl(): void {
  try {
    const url = new URL(window.location.href);
    const raw = url.searchParams.get("hamkor");
    if (raw === null) return;
    const code = normalizePartnerCode(raw);
    if (CODE_RE.test(code)) window.localStorage.setItem(KEY, JSON.stringify({ code, at: Date.now() }));
    url.searchParams.delete("hamkor");
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
  } catch {
    /* localStorage yo'q — kodni kabinetda qo'lda kiritish mumkin */
  }
}

/** Yaqinda kelgan hamkor kodi (yangi taklifnoma yaratishda yuboriladi). */
export function activePartnerCode(): string | undefined {
  try {
    const saved = JSON.parse(window.localStorage.getItem(KEY) ?? "null") as { code?: string; at?: number } | null;
    return saved?.code && CODE_RE.test(saved.code) && Date.now() - (saved.at ?? 0) < TTL_MS ? saved.code : undefined;
  } catch {
    return undefined;
  }
}
