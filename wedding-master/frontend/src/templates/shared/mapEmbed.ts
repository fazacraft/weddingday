/*
 * Taklifnoma sahifasining o'zida xarita ko'rsatish uchun: egasi kiritgan
 * Yandex yoki Google havolasidan joyni aniqlab, Yandex xarita vidjeti
 * (kalitsiz, rasmiy) manzilini qaytaradi. Qisqa havolalardan (yandex.uz/maps/-/…,
 * maps.app.goo.gl/…) joyni brauzerda aniqlab bo'lmaydi — ularda xarita
 * chiqmaydi, faqat "Xaritada ochish" tugmalari qoladi.
 */

interface Point {
  lat: number;
  lng: number;
}

const WIDGET = "https://yandex.uz/map-widget/v1/";

function valid(lat: number, lng: number): Point | null {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180 || (lat === 0 && lng === 0)) return null;
  return { lat, lng };
}

/** "a,b" qatoridan ikki son. */
function pair(value: string | null): [number, number] | null {
  if (!value) return null;
  const m = value.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/);
  return m ? [Number(m[1]), Number(m[2])] : null;
}

function parse(raw: string): URL | null {
  try {
    return new URL(raw.trim());
  } catch {
    return null;
  }
}

/** Yandex: tashkilot sahifasi yoki belgilangan nuqta (pt / whatshere) — tartibi shu. */
function fromYandex(raw: string): string | null {
  const url = parse(raw);
  if (!url || !/(^|\.)yandex\.[a-z.]+$/.test(url.hostname)) return null;
  const org = url.pathname.match(/\/maps\/org\/([^/]+)\/(\d+)/);
  if (org) return `${WIDGET}org/${org[1]}/${org[2]}/`;
  // Yandex'da tartib: uzunlik, kenglik
  const p = pair(url.searchParams.get("whatshere[point]")) ?? pair(url.searchParams.get("pt")) ?? pair(url.searchParams.get("ll"));
  const point = p && valid(p[1], p[0]);
  return point ? widgetAt(point) : null;
}

/** Google: …/@41.31,69.28,17z, ?q=41.31,69.28, !3d41.31!4d69.28 */
function fromGoogle(raw: string): string | null {
  const url = parse(raw);
  if (!url || !/(^|\.)google\.[a-z.]+$|^goo\.gl$/.test(url.hostname)) return null;
  const text = decodeURIComponent(url.href);
  const d = text.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
  const at = text.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  const q = pair(url.searchParams.get("q")) ?? pair(url.searchParams.get("query")) ?? pair(url.searchParams.get("ll"));
  const p = d ? [Number(d[1]), Number(d[2])] : at ? [Number(at[1]), Number(at[2])] : q;
  const point = p && valid(p[0], p[1]);
  return point ? widgetAt(point) : null;
}

function widgetAt({ lat, lng }: Point): string {
  const ll = `${lng.toFixed(6)},${lat.toFixed(6)}`;
  return `${WIDGET}?ll=${ll}&z=16&pt=${ll},pm2rdm`;
}

/** Sahifaga joylanadigan xarita manzili yoki null (joy aniqlanmasa). */
export function mapEmbedUrl(yandexUrl: string, googleUrl: string): string | null {
  return (yandexUrl && fromYandex(yandexUrl)) || (googleUrl && fromGoogle(googleUrl)) || null;
}
