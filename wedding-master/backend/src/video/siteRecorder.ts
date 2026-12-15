/*
 * Taklifnomaning haqiqiy sahifasidan video: Chromium sahifani virtual vaqtda
 * kadrma-kadr ochadi (JPEG'lar diskka), keyin brauzer yopilib, ffmpeg ularni
 * qog'oz ramka, yakuniy karta va musiqa bilan yig'adi. Ikki bosqich ataylab
 * ketma-ket: 1 GB xotirali serverda ikkalasi birga sig'maydi.
 */
import fsp from 'fs/promises';
import os from 'os';
import path from 'path';
import sharp from 'sharp';
import { Chrome, PROFILE_PREFIX, type Page } from './chrome';
import { resolveAsset } from './assets';
import {
  DISC_SIZE, END_ENTER, FIT_SCRIPT, OPEN_BUTTON, SITE_BOX, VIEW,
  discHtml, endHtml, frameHtml, scenarioFor, type ArtText, type SiteScenario,
} from './siteScenes';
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
  /** Yakuniy kartadagi aylanuvchi plastinka joyi (bo'lsa) */
  disc: { x: number; y: number } | null;
}

export const SITE_FPS = 30;
const STEP = 1000 / SITE_FPS;
const TAP_AT = 1.9;
/** Kirish ekrani yo'qolgach bosh sahifada turish (undan keyin kerak bo'lsa pastga varaqlanadi) */
const HERO_HOLD = 3.4;
/** Ochilish animatsiyasi bundan uzoq davom etsa — tugma yo'qolmadi, kutib o'tirilmaydi */
const MAX_OPENING = 9;
const SCROLL = 1;
const END_FADE = 0.8;
const END_CARD = 6;
/** Stories va Shorts chegarasi — 60 s */
const MAX_DURATION = 58;
/** Baland sahifani varaqlash tezligi, CSS px/s */
const READ_SPEED = 170;
/** Artiladigan karta: kelgach kutish va artish davomiyligi */
const SCRATCH_WAIT = 0.5;
const SCRATCH_TIME = 1.7;

export interface Section {
  top: number;
  height: number;
  chars: number;
  scratch?: boolean;
}

interface Move {
  from: number;
  to: number;
  y0: number;
  y1: number;
  ease: boolean;
}

interface Plan {
  moves: Move[];
  endAt: number;
  /** Artish boshlanadigan payt, s */
  scratchAt: number | null;
}

/** Ketma-ket kichik bo'limlar bitta ekranga sig'sa, bitta to'xtash bo'ladi. */
export function groupSections(sections: Section[]): Section[] {
  const stops: Section[] = [];
  for (const s of sections) {
    const last = stops[stops.length - 1];
    if (last && s.top + s.height - last.top <= VIEW.height * 0.94) {
      last.height = s.top + s.height - last.top;
      last.chars += s.chars;
      last.scratch ||= s.scratch;
    } else {
      stops.push({ ...s });
    }
  }
  return stops;
}

/**
 * Bosh sahifadan keyingi harakat: har to'xtashda matn uzunligiga qarab turadi.
 * Ekrandan past bo'lim o'rtaga olinadi, balandi boshidan oxirigacha varaqlanadi.
 */
export function planMoves(sections: Section[], start: number, maxScroll: number): Plan {
  const clamp = (y: number) => Math.min(Math.max(0, y), maxScroll);
  const stops: { y: number; pan: number; hold: number; scratch: boolean }[] = [];
  let at = 0;
  for (const s of groupSections(sections)) {
    const spare = VIEW.height - s.height;
    const hero = stops.length === 0 && s.top < 8;
    const y = hero ? 0 : clamp(spare > 0 ? s.top - spare / 2 : s.top);
    const end = clamp(s.top + s.height - VIEW.height);
    const hold = Math.min(6.5, Math.max(3.8, 2.6 + s.chars / 45));
    // Oxirgi kichik bo'limlar sahifa tugagani uchun oldingi ekranning o'zida ko'ringan
    if (!hero && Math.abs(y - at) < 60 && end - y < 60) continue;
    stops.push({ y, pan: Math.max(0, end - y), hold: hero ? 0 : hold, scratch: Boolean(s.scratch) });
    at = Math.max(y, end);
  }
  const scrolls = stops.filter((s) => s.hold > 0).length * SCROLL;
  const pans = stops.reduce((sum, s) => sum + s.pan / READ_SPEED, 0);
  const holds = stops.reduce((sum, s) => sum + s.hold, 0);
  const scratch = stops.some((s) => s.scratch) ? SCRATCH_WAIT + SCRATCH_TIME : 0;
  const free = MAX_DURATION - END_CARD - start - scrolls - scratch;
  // Uzun taklifnomada hammasi bir xil tezlashadi, lekin varaqlash 2 baravardan oshmaydi
  const k = Math.min(1, Math.max(0, free) / (pans + holds || 1));
  const speed = READ_SPEED / Math.max(0.5, k);
  const floor = stops.length > 8 ? 1.6 : 2.2;

  const moves: Move[] = [];
  let scratchAt: number | null = null;
  let t = start;
  let y = 0;
  for (const s of stops) {
    if (s.hold > 0) {
      moves.push({ from: t, to: t + SCROLL, y0: y, y1: s.y, ease: true });
      t += SCROLL;
      y = s.y;
    }
    if (s.scratch) {
      scratchAt = t + SCRATCH_WAIT;
      t += SCRATCH_WAIT + SCRATCH_TIME;
    }
    const hold = s.hold && Math.max(floor, s.hold * k);
    if (s.pan > 8) {
      const dur = Math.max(1, s.pan / speed);
      t += hold / 2;
      moves.push({ from: t, to: t + dur, y0: y, y1: y + s.pan, ease: false });
      t += dur + (s.hold ? hold / 2 : 0.8);
      y += s.pan;
    } else {
      t += hold;
    }
  }
  return { moves, endAt: t, scratchAt };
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

const FRAME = { width: 1080, height: 1920 };
const END_FRAMES = Math.round(END_ENTER * SITE_FPS);
const frameName = (prefix: string, n: number) => `${prefix}${String(n).padStart(5, '0')}.jpg`;

/** Belgi rasmi sahifaga ichiga joylab beriladi (chizish sahifasi faylga ham, saytga ham murojaat qilmaydi). */
async function emblemUri(scene: SiteScenario, web: string): Promise<string> {
  if (!scene.emblem || scene.emblem === 'disc') return '';
  const file = resolveAsset(scene.emblem.src, web);
  const data = await fsp.readFile(file).catch(() => null);
  if (!data) {
    console.warn(`video: yakuniy belgi topilmadi (${scene.emblem.src})`);
    return '';
  }
  if (file.endsWith('.svg')) return `data:image/svg+xml;base64,${data.toString('base64')}`;
  // Rasmlarning shaffof chetlari har xil — kesilmasa belgi kartada kichik va qiyshiq turadi
  const png = await sharp(data).trim().png().toBuffer();
  return `data:image/png;base64,${png.toString('base64')}`;
}

/** Ramka, plastinka va yakuniy kartaning kirish animatsiyasi kadrlari. */
async function drawArt(page: Page, dir: string, web: string, input: SiteInput): Promise<SiteFootage['disc']> {
  const scene = scenarioFor(input.invitation.template);
  await page.intercept(guard(input.base));
  await page.transparent();
  const load = async (html: string) => {
    await page.setHtml(html);
    return page.evaluate<SiteFootage['disc']>(FIT_SCRIPT);
  };
  const save = async (name: string, size: typeof FRAME) =>
    fsp.writeFile(path.join(dir, name), await page.screenshot({ format: 'png' }, size));

  await load(frameHtml(scene.style, input.text));
  await save('frame.png', FRAME);
  if (scene.emblem === 'disc') {
    await load(discHtml(scene.style));
    await save('disc.png', { width: DISC_SIZE, height: DISC_SIZE });
  }
  const disc = await load(endHtml(scene, input.text, await emblemUri(scene, web)));
  await page.evaluate(VIRTUAL_TIME);
  await page.evaluate('__vt.step(0)');
  for (let f = 0; f < END_FRAMES; f++) {
    await fsp.writeFile(path.join(dir, frameName('e', f)), await page.screenshot({ format: 'jpeg', quality: 92 }, FRAME));
    await page.evaluate(`__vt.step(${STEP})`);
  }
  return disc;
}

/**
 * Sahifada shart bajarilguncha va shrift, rasmlar yuklanguncha kutadi. Video vaqti
 * bu paytda deyarli turadi (step — React taymerlari ishlashi uchun), shuning uchun
 * sekin yuklangan rasm ham videoda birdan paydo bo'lmaydi.
 */
async function settle(page: Page, condition: string, step: number): Promise<void> {
  const deadline = Date.now() + 60_000;
  for (;;) {
    const ready = await page
      .evaluate<boolean>(
        `(() => {
          if (!window.__vt || !document.body) return false;
          if (${step}) __vt.step(${step});
          const imgs = [...document.images];
          for (const i of imgs) i.loading = 'eager';
          return Boolean(${condition}) && document.fonts.status === 'loaded' && imgs.every((i) => i.complete);
        })()`
      )
      .catch(() => false);
    if (ready) break;
    if (Date.now() > deadline) throw new Error('Taklifnoma sahifasi ochilmadi');
    await new Promise((r) => setTimeout(r, 120));
  }
  const decoded = page.evaluate(`(async () => { await Promise.all([...document.images].map((i) => i.decode().catch(() => {}))); })()`);
  await Promise.race([decoded.catch(() => {}), new Promise((r) => setTimeout(r, 20_000))]);
}

/** Bo'limlarning sahifadagi joyi: kirish animatsiyasidagi siljishlar (transform) hisobga olinmaydi. */
const measure = (scene: SiteScenario) => `(() => {
  const topOf = (el) => { let y = 0; for (let n = el; n; n = n.offsetParent) y += n.offsetTop; return y; };
  const all = [...document.querySelectorAll(${inline(scene.sections)})].filter((el) => el.offsetHeight > 40);
  // Ichma-ich bo'limlar: ekranga sig'sa tashqisi, sig'masa ichkilari
  const fits = (el) => el.offsetHeight <= innerHeight;
  const picked = all.filter((el) =>
    !(all.some((o) => o !== el && el.contains(o)) && !fits(el)) && !all.some((o) => o !== el && o.contains(el) && fits(o)));
  const card = ${scene.scratch ? `document.querySelector(${inline(scene.scratch)})` : 'null'};
  const sections = picked.map((el) => ({
    top: topOf(el), height: el.offsetHeight, chars: el.innerText.trim().length, scratch: Boolean(card && el.contains(card)),
  })).sort((a, b) => a.top - b.top);
  return { sections, max: document.documentElement.scrollHeight - innerHeight };
})()`;

const TAP_CSS = `.vd-tap { position: fixed; z-index: 99999; width: 58px; height: 58px; margin: -29px 0 0 -29px; border-radius: 50%; border: 3px solid rgba(255,255,255,.95);
    background: rgba(255,255,255,.28); box-shadow: 0 4px 14px rgba(0,0,0,.35); opacity: 0; transition: opacity .3s ease, transform .18s ease; pointer-events: none; }
  .vd-tap.on { opacity: 1; } .vd-tap.press { transform: scale(.72); background: rgba(255,255,255,.55); }`;

/** Kartani barmoq bilan artish: bir necha zigzag, haqiqiy sichqoncha hodisalari orqali. */
class Scratcher {
  private box: { x: number; y: number; w: number; h: number } | null = null;
  private last = -1;

  constructor(
    private page: Page,
    private selector: string,
    private from: number
  ) {}

  private point(p: number): { x: number; y: number } {
    const b = this.box!;
    const rows = 5;
    const r = Math.min(rows - 1e-6, p * rows);
    const row = Math.floor(r);
    const along = row % 2 ? 1 - (r - row) : r - row;
    return { x: b.x + b.w * (0.06 + 0.88 * along), y: b.y + b.h * (0.1 + (0.8 * r) / rows) };
  }

  private mouse(type: string, at: { x: number; y: number }): Promise<void> {
    return this.page.send('Input.dispatchMouseEvent', { type, ...at, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
  }

  async frame(t: number): Promise<void> {
    const p = (t - this.from) / SCRATCH_TIME;
    if (p < 0 || this.last >= 1) return;
    if (this.last < 0) {
      this.box = await this.page.evaluate(`(() => {
        const r = document.querySelector(${inline(this.selector)})?.getBoundingClientRect();
        return r && r.width ? { x: r.left, y: r.top, w: r.width, h: r.height } : null;
      })()`);
      if (!this.box) {
        this.last = 1;
        return;
      }
      await this.mouse('mousePressed', this.point(0));
      this.last = 0;
    }
    const to = Math.min(1, p);
    // Bir kadr ichida bir nechta nuqta: iz uzilib qolmasin
    for (let i = 1; i <= 4; i++) await this.mouse('mouseMoved', this.point(this.last + ((to - this.last) * i) / 4));
    this.last = to;
    const at = this.point(to);
    if (to >= 1) await this.mouse('mouseReleased', at);
    await this.page.evaluate(`(() => {
      const tap = document.querySelector('.vd-tap');
      tap.style.left = '${at.x.toFixed(1)}px'; tap.style.top = '${at.y.toFixed(1)}px';
      tap.classList.toggle('on', ${to < 1}); tap.classList.toggle('press', ${to < 1});
    })()`);
  }
}

export async function filmSite(input: SiteInput, web: string, onProgress: (value: number) => Promise<void>): Promise<SiteFootage> {
  const scene = scenarioFor(input.invitation.template);
  await sweepTmp();
  const dir = await fsp.mkdtemp(path.join(os.tmpdir(), TMP_PREFIX));
  let chrome: Chrome | null = null;
  try {
    chrome = await Chrome.launch(input.chrome);
    const art = await chrome.newPage(FRAME.width, FRAME.height, 1, false);
    const disc = await drawArt(art, dir, web, input);
    await art.close();

    const page = await chrome.newPage(VIEW.width, VIEW.height, VIEW.scale, true);
    await page.intercept(guard(input.base));
    // Ma'lumot to'g'ridan-to'g'ri beriladi: tasdiqlangan qoralama ham, eskirgan kesh ham muammo emas
    await page.onNewDocument(
      `Object.defineProperty(window, '__INVITATION__', { get: () => (${inline(input.invitation)}), set() {} });${VIRTUAL_TIME}`
    );
    await page.goto(`${input.base}/${input.invitation.slug}`);
    await settle(page, `document.querySelector(${inline(OPEN_BUTTON)})`, 16);

    // Sahifa ostidagi "Beluga'da tayyorlangan" belgisi ham yashiriladi: havola yakuniy kartada bor
    const css = `html { scroll-snap-type: none !important; scroll-behavior: auto !important; }
      ${scene.hide}, [class*="tpl-"] ~ aside { display: none !important; }
      ${scene.blank ? `${scene.blank} { visibility: hidden !important; }` : ''} ${TAP_CSS}`;
    const t0 = await page.evaluate<number>(`(() => {
      const style = document.createElement('style'); style.textContent = ${inline(css)}; document.head.appendChild(style);
      const open = window.__vdOpen = document.querySelector(${inline(OPEN_BUTTON)});
      const r = open.getBoundingClientRect();
      const tap = document.createElement('div'); tap.className = 'vd-tap';
      tap.style.left = r.left + r.width / 2 + 'px'; tap.style.top = r.top + r.height * 0.55 + 'px';
      document.body.appendChild(tap);
      return __vt.now;
    })()`);

    let frames = 0;
    // Uzunligi sahifalar o'lchangach ma'lum bo'ladi, ungacha taxminan
    let total = 50 * SITE_FPS;
    const shoot = async (scrollY: number | null) => {
      await page.evaluate(`__vt.step(${STEP}, ${scrollY === null ? 'null' : scrollY.toFixed(2)})`);
      const jpeg = await page.screenshot({ format: 'jpeg', quality: 92 });
      await fsp.writeFile(path.join(dir, frameName('f', frames++)), jpeg);
      if (frames % 10 === 0) await onProgress(Math.min(1, frames / total));
    };
    const now = () => frames / SITE_FPS;

    while (now() < TAP_AT - 0.8) await shoot(null);
    await page.evaluate(`document.querySelector('.vd-tap').classList.add('on')`);
    while (now() < TAP_AT) await shoot(null);
    await page.evaluate(`document.querySelector('.vd-tap').classList.add('press'); window.__vdOpen.click()`);
    // Ba'zi shablonlar (Bog') sahifani faqat bosilgandan keyin yaratadi
    await settle(page, 'true', 0);
    while (now() < TAP_AT + 0.2) await shoot(null);
    await page.evaluate(`document.querySelector('.vd-tap').classList.remove('on', 'press')`);

    // Ochilish tugagani: kirish ekrani (tugma bilan birga) sahifadan olib tashlanadi
    while (now() < TAP_AT + MAX_OPENING && (await page.evaluate<boolean>('window.__vdOpen.isConnected'))) await shoot(null);
    await settle(page, 'true', 0);
    const heroEnd = now() + HERO_HOLD;
    while (now() < heroEnd) await shoot(null);

    const layout = await page.evaluate<{ sections: Section[]; max: number }>(measure(scene));
    if (layout.sections.length < 2 || layout.max < VIEW.height / 2) throw new Error('Sahifalar topilmadi');
    const { moves, endAt, scratchAt } = planMoves(layout.sections, now(), layout.max);
    // Yakuniy karta kadrni to'liq yopguncha olinadi, qolgani oxirgi kadr ustida
    total = Math.ceil((endAt + END_FADE) * SITE_FPS);
    const scratcher = scene.scratch && scratchAt !== null ? new Scratcher(page, scene.scratch, scratchAt) : null;
    while (frames < total) {
      await scratcher?.frame(now());
      await shoot(scrollAt(moves, now()));
    }

    const playedAt = await page.evaluate<number | null>('__vt.playedAt');
    const musicAt = playedAt === null ? TAP_AT : Math.max(0, (playedAt - t0) / 1000);
    return { dir, frames, musicAt, endAt, duration: endAt + END_CARD, posterAt: heroEnd - 0.4, disc };
  } catch (err) {
    await fsp.rm(dir, { recursive: true, force: true });
    throw err;
  } finally {
    await chrome?.close();
  }
}

const YUV = 'out_color_matrix=bt709:out_range=tv';

/** ffmpeg kirishlari va filtri; musiqa kirishlari `music` raqamidan boshlanadi. */
export function composeArgs(film: SiteFootage): { inputs: string[]; filter: string; music: number } {
  const tail = film.duration - film.endAt;
  const file = (name: string) => path.join(film.dir, name);
  const rate = ['-framerate', String(SITE_FPS)];
  const enter = `format=yuva420p,fade=in:st=0:d=${END_FADE}:alpha=1,setpts=PTS-STARTPTS+${film.endAt.toFixed(3)}/TB`;
  // scale filtri yuv'dan yuv'ga matritsani taxminiy almashtiradi (och ranglar ko'karadi), colorspace — aniq va tez
  const fromJpeg =
    'colorspace=ispace=bt470bg:irange=pc:iprimaries=bt709:itrc=bt709:space=bt709:range=tv:primaries=bt709:trc=bt709:format=yuv420p:fast=1';
  const { disc } = film;
  return {
    inputs: [
      ...rate, '-i', file('f%05d.jpg'),
      '-i', file('frame.png'),
      ...rate, '-i', file('e%05d.jpg'),
      ...(disc ? ['-loop', '1', ...rate, '-t', tail.toFixed(2), '-i', file('disc.png')] : []),
    ],
    music: disc ? 4 : 3,
    // Hammasi bir marta BT.709 yuv'ga o'tkaziladi — RGB'da ustma-ust qo'yish serverda ikki baravar sekin
    filter: [
      `[0:v]${fromJpeg},tpad=stop_mode=clone:stop_duration=${tail.toFixed(2)},pad=1080:1920:${SITE_BOX.x}:${SITE_BOX.y}[site]`,
      `[1:v]scale=${YUV},format=yuva420p[paper]`,
      `[site][paper]overlay[framed]`,
      `[2:v]${fromJpeg},tpad=stop_mode=clone:stop_duration=${Math.max(0, tail - END_ENTER).toFixed(2)},${enter}[end]`,
      ...(disc
        ? [
            `[framed][end]overlay=eof_action=pass[a1]`,
            `[3:v]format=rgba,rotate=a=t*2*PI/1.8:c=none:ow=${DISC_SIZE}:oh=${DISC_SIZE},scale=${YUV},${enter}[disc]`,
            `[a1][disc]overlay=${disc.x}:${disc.y}:eof_action=pass,format=yuv420p[v]`,
          ]
        : [`[framed][end]overlay=eof_action=pass,format=yuv420p[v]`]),
    ].join(';'),
  };
}
