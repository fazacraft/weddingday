/*
 * Taklifnomaning haqiqiy sahifasidan video: Chromium sahifani virtual vaqtda
 * kadrma-kadr ochadi (JPEG'lar diskka), keyin brauzer yopilib, ffmpeg ularni
 * qog'oz ramka, yakuniy karta va musiqa bilan yig'adi. Ikki bosqich ataylab
 * ketma-ket: 1 GB xotirali serverda ikkalasi birga sig'maydi.
 */
import fsp from 'fs/promises';
import os from 'os';
import path from 'path';
import { Chrome, PROFILE_PREFIX, type Page } from './chrome';
import { DISC_SIZE, FIT_SCRIPT, SITE_BOX, SITE_SCENARIOS, VIEW, discHtml, endHtml, frameHtml, type ArtText } from './siteScenes';
import { VIRTUAL_TIME } from './virtualTime';

export interface SiteInput {
  chrome: string;
  /** Sayt ichki manzili: "http://127.0.0.1:5050" (BASE_PATH bilan) */
  base: string;
  /** Mehmonga ko'rinadigan ma'lumot (publicInvitation) */
  invitation: { slug: string; template: string } & Record<string, unknown>;
  text: ArtText;
}

export interface SiteFootage {
  dir: string;
  frames: number;
  /** Musiqa boshlanadigan payt, s */
  musicAt: number;
  /** Yakuniy karta boshlanadigan payt va videoning umumiy uzunligi, s */
  endAt: number;
  duration: number;
  posterAt: number;
  disc: { x: number; y: number };
}

export const SITE_FPS = 30;
const STEP = 1000 / SITE_FPS;
const TAP_AT = 1.9;
const SCROLL = 1;
const END_FADE = 0.8;
const END_CARD = 6;
/** Stories va Shorts chegarasi — 60 s */
const MAX_DURATION = 58;
/** Baland sahifani varaqlash tezligi, CSS px/s */
const READ_SPEED = 170;

interface PageInfo {
  top: number;
  height: number;
  chars: number;
}

interface Move {
  from: number;
  to: number;
  y0: number;
  y1: number;
  ease: boolean;
}

/** Sahifalar bo'ylab harakat: har birida matn uzunligiga qarab to'xtaydi. */
export function planMoves(pages: PageInfo[], start: number, maxScroll: number): { moves: Move[]; endAt: number } {
  const holds = pages.map((p) => Math.min(6.5, Math.max(3.8, 2.6 + p.chars / 45)));
  const extras = pages.map((p) => Math.max(0, Math.min(p.top + p.height - VIEW.height, maxScroll) - p.top));
  const fixed = start + pages.length * SCROLL + END_CARD + extras.reduce((sum, e) => sum + e / READ_SPEED, 0);
  const total = holds.reduce((sum, h) => sum + h, 0);
  // Juda uzun bo'lib ketsa to'xtashlar qisqaradi, lekin o'qib ulgurish uchun 2.6 s dan kam emas
  const k = Math.min(1, Math.max(0, MAX_DURATION - fixed) / (total || 1));
  const moves: Move[] = [];
  let t = start;
  let y = 0;
  pages.forEach((p, i) => {
    const top = Math.min(p.top, maxScroll);
    moves.push({ from: t, to: t + SCROLL, y0: y, y1: top, ease: true });
    t += SCROLL;
    y = top;
    const hold = Math.max(2.6, holds[i] * k);
    if (extras[i] > 8) {
      const dur = Math.max(1, extras[i] / READ_SPEED);
      t += hold / 2;
      moves.push({ from: t, to: t + dur, y0: y, y1: y + extras[i], ease: false });
      t += dur + hold / 2;
      y += extras[i];
    } else {
      t += hold;
    }
  });
  return { moves, endAt: t };
}

export function scrollAt(moves: Move[], t: number): number {
  let y = 0;
  for (const m of moves) {
    if (t < m.from) break;
    const p = Math.min(1, (t - m.from) / (m.to - m.from));
    const e = m.ease ? (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2) : p;
    y = m.y0 + (m.y1 - m.y0) * e;
  }
  return y;
}

const FONT_HOSTS = new Set(['fonts.googleapis.com', 'fonts.gstatic.com']);

/** Faqat o'z saytimiz va shriftlar; API'ga yozilmaydi (ochilishlar sanalmasin). */
function guard(base: string) {
  const origin = new URL(base).origin;
  return ({ url, method }: { url: string; method: string }): boolean | number => {
    if (url.startsWith('data:') || url.startsWith('blob:') || url.startsWith('about:')) return true;
    const u = new URL(url);
    if (u.origin === origin) return /\/api\//.test(u.pathname) ? 404 : method === 'GET';
    return u.protocol === 'https:' && FONT_HOSTS.has(u.hostname);
  };
}

/** Sahifada bajariladigan skript ichiga qiymat joylash. */
const inline = (value: unknown) => JSON.stringify(value);

const TMP_PREFIX = 'beluga-film-';

/** Vaqt chegarasida majburan to'xtatilgan ishlardan qolgan kadrlar (har biri ~200 MB). */
async function sweepTmp(): Promise<void> {
  const names = await fsp.readdir(os.tmpdir()).catch(() => [] as string[]);
  for (const name of names) {
    if (!name.startsWith(TMP_PREFIX) && !name.startsWith(PROFILE_PREFIX)) continue;
    const full = path.join(os.tmpdir(), name);
    const info = await fsp.stat(full).catch(() => null);
    if (info && Date.now() - info.mtimeMs > 60 * 60_000) await fsp.rm(full, { recursive: true, force: true }).catch(() => {});
  }
}

async function drawArt(page: Page, dir: string, input: SiteInput): Promise<{ x: number; y: number }> {
  const { colors } = SITE_SCENARIOS[input.invitation.template];
  await page.intercept(guard(input.base));
  await page.transparent();
  const shot = async (html: string, name: string, size: { width: number; height: number }) => {
    await page.setHtml(html);
    const spot = await page.evaluate<{ x: number; y: number } | null>(FIT_SCRIPT);
    await fsp.writeFile(path.join(dir, name), await page.screenshot({ format: 'png' }, size));
    return spot;
  };
  await shot(frameHtml(colors, input.text), 'frame.png', { width: 1080, height: 1920 });
  await shot(discHtml(colors), 'disc.png', { width: DISC_SIZE, height: DISC_SIZE });
  return (await shot(endHtml(colors, input.text), 'end.png', { width: 1080, height: 1920 })) ?? { x: 390, y: 450 };
}

/** Sahifa yuklanguncha virtual vaqtni sekin aylantirib turadi (React taymerlari ishlashi uchun). */
async function waitReady(page: Page, open: string): Promise<void> {
  const deadline = Date.now() + 60_000;
  for (;;) {
    const ready = await page
      .evaluate<boolean>(
        `(() => {
          if (!window.__vt || !document.body) return false;
          __vt.step(16);
          const imgs = [...document.images];
          for (const i of imgs) i.loading = 'eager';
          return Boolean(document.querySelector(${inline(open)})) && document.fonts.status === 'loaded' && imgs.every((i) => i.complete);
        })()`
      )
      .catch(() => false);
    if (ready) break;
    if (Date.now() > deadline) throw new Error('Taklifnoma sahifasi ochilmadi');
    await new Promise((r) => setTimeout(r, 120));
  }
  // Keyingi sahifalarning shrift va rasmlari ham oldindan: keyin yuklansa matn videoda sakraydi
  const warm = page.evaluate(`(async () => {
    await Promise.all([...document.fonts].filter((f) => /Fraunces|Yellowtail/.test(f.family)).map((f) => f.load().catch(() => {})));
    await Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
  })()`);
  await Promise.race([warm.catch(() => {}), new Promise((r) => setTimeout(r, 20_000))]);
}

export async function filmSite(input: SiteInput, onProgress: (value: number) => Promise<void>): Promise<SiteFootage> {
  const scenario = SITE_SCENARIOS[input.invitation.template];
  await sweepTmp();
  const dir = await fsp.mkdtemp(path.join(os.tmpdir(), TMP_PREFIX));
  let chrome: Chrome | null = null;
  try {
    chrome = await Chrome.launch(input.chrome);
    const art = await chrome.newPage(1080, 1920, 1, false);
    const disc = await drawArt(art, dir, input);
    await art.close();

    const page = await chrome.newPage(VIEW.width, VIEW.height, VIEW.scale, true);
    await page.intercept(guard(input.base));
    // Ma'lumot to'g'ridan-to'g'ri beriladi: tasdiqlangan qoralama ham, eskirgan kesh ham muammo emas
    await page.onNewDocument(
      `Object.defineProperty(window, '__INVITATION__', { get: () => (${inline(input.invitation)}), set() {} });${VIRTUAL_TIME}`
    );
    await page.goto(`${input.base}/${input.invitation.slug}`);
    await waitReady(page, scenario.open);

    const css = `html { scroll-snap-type: none !important; scroll-behavior: auto !important; } ${scenario.css}
      .vd-tap { position: fixed; z-index: 99999; width: 58px; height: 58px; margin: -29px 0 0 -29px; border-radius: 50%; border: 3px solid rgba(255,255,255,.95);
        background: rgba(255,255,255,.28); box-shadow: 0 4px 14px rgba(0,0,0,.35); opacity: 0; transition: opacity .3s ease, transform .18s ease; pointer-events: none; }
      .vd-tap.on { opacity: 1; } .vd-tap.press { transform: scale(.72); background: rgba(255,255,255,.55); }`;
    const layout = await page.evaluate<{ pages: PageInfo[]; max: number; t0: number }>(`(() => {
      const style = document.createElement('style'); style.textContent = ${inline(css)}; document.head.appendChild(style);
      const r = document.querySelector(${inline(scenario.open)}).getBoundingClientRect();
      const tap = document.createElement('div'); tap.className = 'vd-tap';
      tap.style.left = r.left + r.width / 2 + 'px'; tap.style.top = r.top + r.height * 0.55 + 'px';
      document.body.appendChild(tap);
      const pages = [...document.querySelectorAll(${inline(scenario.pages)})].map((el) => {
        const b = el.getBoundingClientRect();
        return { top: b.top + scrollY, height: b.height, chars: el.innerText.trim().length };
      });
      return { pages, max: document.documentElement.scrollHeight - innerHeight, t0: __vt.now };
    })()`);
    if (layout.pages.length < 2) throw new Error('Sahifalar topilmadi');

    const heroEnd = TAP_AT + scenario.opening + scenario.heroHold;
    const { moves, endAt } = planMoves(layout.pages.slice(1), heroEnd, layout.max);
    // Yakuniy karta kadrni to'liq yopguncha olinadi, qolgani oxirgi kadr ustida
    const frames = Math.ceil((endAt + END_FADE) * SITE_FPS);
    const cues: [number, string][] = [
      [TAP_AT - 0.8, `document.querySelector('.vd-tap').classList.add('on')`],
      [TAP_AT, `document.querySelector('.vd-tap').classList.add('press'); document.querySelector(${inline(scenario.open)}).click()`],
      [TAP_AT + 0.2, `document.querySelector('.vd-tap').classList.remove('on', 'press')`],
    ];
    let musicAt = TAP_AT;
    for (let f = 0; f < frames; f++) {
      const t = f / SITE_FPS;
      while (cues.length && cues[0][0] <= t) await page.evaluate(`(() => { ${cues.shift()![1]}; })()`);
      await page.evaluate(`__vt.step(${STEP}, ${t < heroEnd ? 'null' : scrollAt(moves, t).toFixed(2)})`);
      const jpeg = await page.screenshot({ format: 'jpeg', quality: 92 });
      await fsp.writeFile(path.join(dir, `f${String(f).padStart(5, '0')}.jpg`), jpeg);
      if (f % 10 === 0) await onProgress(f / frames);
    }
    const playedAt = await page.evaluate<number | null>('__vt.playedAt');
    if (playedAt !== null) musicAt = Math.max(0, (playedAt - layout.t0) / 1000);
    return { dir, frames, musicAt, endAt, duration: endAt + END_CARD, posterAt: heroEnd - 0.4, disc };
  } catch (err) {
    await fsp.rm(dir, { recursive: true, force: true });
    throw err;
  } finally {
    await chrome?.close();
  }
}

const YUV = 'out_color_matrix=bt709:out_range=tv';

/** ffmpeg kirishlari va filtri; musiqa kirishlari 4-raqamdan boshlanadi. */
export function composeArgs(film: SiteFootage): { inputs: string[]; filter: string } {
  const tail = film.duration - film.endAt;
  const file = (name: string) => path.join(film.dir, name);
  const still = (name: string) => ['-loop', '1', '-framerate', String(SITE_FPS), '-t', tail.toFixed(2), '-i', file(name)];
  const shift = `setpts=PTS-STARTPTS+${film.endAt.toFixed(3)}/TB`;
  return {
    inputs: ['-framerate', String(SITE_FPS), '-i', file('f%05d.jpg'), '-i', file('frame.png'), ...still('end.png'), ...still('disc.png')],
    // Hammasi bir marta BT.709 yuv'ga o'tkaziladi — RGB'da ustma-ust qo'yish serverda ikki baravar sekin
    filter: [
      `[0:v]scale=in_color_matrix=bt601:in_range=pc:${YUV},format=yuv420p,tpad=stop_mode=clone:stop_duration=${tail.toFixed(2)},pad=1080:1920:${SITE_BOX.x}:${SITE_BOX.y}[site]`,
      `[1:v]scale=${YUV},format=yuva420p[paper]`,
      `[site][paper]overlay[framed]`,
      `[2:v]scale=${YUV},format=yuva420p,fade=in:st=0:d=${END_FADE}:alpha=1,${shift}[end]`,
      `[3:v]format=rgba,rotate=a=t*2*PI/1.8:c=none:ow=${DISC_SIZE}:oh=${DISC_SIZE},scale=${YUV},format=yuva420p,fade=in:st=0:d=${END_FADE}:alpha=1,${shift}[disc]`,
      `[framed][end]overlay=eof_action=pass[a1]`,
      `[a1][disc]overlay=${film.disc.x}:${film.disc.y}:eof_action=pass,format=yuv420p[v]`,
    ].join(';'),
  };
}
