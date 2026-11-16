import { createCanvas, Path2D, type Canvas, type Image, type SKRSContext2D } from '@napi-rs/canvas';
import { THEMES, themeFor, type AssetSpec, type Theme } from './themes';
import { MONTHS, WEEKDAYS, WEEKDAY_SHORT, dateParts, paragraphs, uz, uzUpper } from './text';

/*
 * Video taklifnoma kadrlari (1080×1920, Instagram/Telegram stories o'lchami).
 * Bitta fon ustida beshta sahna almashadi:
 *   1. juftlik rasmi va ismlar   2. taklif matni (maktub)   3. sana va kalendar
 *   4. to'yxona                  5. "Sizni kutamiz" va taklifnoma havolasi
 * Har bir sahna o'qishga yetadigan darajada uzun (mijozlar "tez ketib qoldi" degan).
 * Birinchi kadrning o'zida rasm va sarlavha ko'rinadi — Telegram uni muqova qiladi.
 */

export const W = 1080;
export const H = 1920;
export const FPS = 30;

/** Bump qilinsa, barcha videolar qayta tayyorlanadi (kesh kaliti shu bilan o'zgaradi). */
export const RENDERER_VERSION = 1;

export interface VideoInput {
  template: string;
  groomName: string;
  brideName: string;
  eventTitle: string;
  inviteText: string;
  greetingHeading: string;
  greetingMessage: string;
  date: string;
  time: string;
  venueName: string;
  venueAddress: string;
  venueLandmark: string;
  /** Ko'rsatiladigan havola: "beluga.uz/mirodil-jasmina" */
  link: string;
  /** Diskdagi fayllar (yuklanmagan bo'lsa null) */
  photo: string | null;
  venuePhoto: string | null;
}

export interface LoadRequest {
  /** "video:<nom>", "web:<yo'l>" yoki diskdagi to'liq yo'l */
  src: string;
  width: number;
  /** Berilsa — rasm shu o'lchamga qirqiladi (cover, yuzlarga qarab) */
  height?: number;
  color?: string;
}
export type Loader = (req: LoadRequest) => Promise<Image | null>;

export interface Plan {
  duration: number;
  /** Muqova uchun kadr vaqti */
  posterTime: number;
  draw(ctx: SKRSContext2D, t: number): void;
}

type Ctx = SKRSContext2D;

const SCENES = {
  hero: [0, 7.4],
  letter: [7.4, 14.4],
  date: [14.4, 21.2],
  venue: [21.2, 27.6],
  final: [27.6, 35],
} as const;
const DURATION = SCENES.final[1];

/* ---------- yordamchilar ---------- */

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const easeOut = (p: number) => 1 - (1 - p) ** 3;
const easeInOut = (p: number) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2);
/** start soniyadan dur davomida 0 → 1 (yumshoq) */
const ramp = (t: number, start: number, dur: number) => easeOut(clamp((t - start) / dur));
const font = (spec: string, size: number) => spec.replace('{size}', size.toFixed(1));

/** Kichik, takrorlanadigan tasodifiy sonlar — har safar bir xil video chiqishi uchun. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

interface TextOpts {
  font: string;
  color: string;
  align?: 'left' | 'right' | 'center';
  alpha?: number;
  spacing?: number;
}

function drawText(ctx: Ctx, text: string, x: number, y: number, o: TextOpts): void {
  if (!text || (o.alpha ?? 1) <= 0.002) return;
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  ctx.font = o.font;
  ctx.fillStyle = o.color;
  ctx.textAlign = o.align ?? 'center';
  ctx.textBaseline = 'alphabetic';
  if (o.spacing) {
    ctx.letterSpacing = `${o.spacing}px`;
    // Harf oralig'i oxirgi harfdan keyin ham qo'shiladi — markazni to'g'rilaymiz
    if ((o.align ?? 'center') === 'center') x += o.spacing / 2;
  }
  ctx.fillText(text, x, y);
  ctx.restore();
}

function measure(ctx: Ctx, text: string, fontStr: string, spacing = 0): number {
  ctx.save();
  ctx.font = fontStr;
  ctx.letterSpacing = `${spacing}px`;
  const w = ctx.measureText(text).width;
  ctx.restore();
  return w;
}

/** Matn maxWidth'ga sig'adigan shrift o'lchami (size'dan katta emas). */
function fitSize(ctx: Ctx, text: string, spec: string, size: number, maxWidth: number, spacing = 0): number {
  const w = measure(ctx, text, font(spec, size), spacing);
  return w <= maxWidth ? size : Math.max(size * 0.45, (size * maxWidth) / w);
}

function wrap(ctx: Ctx, text: string, fontStr: string, maxWidth: number): string[] {
  const words = text.split(' ').filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (line && measure(ctx, next, fontStr) > maxWidth) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

function roundRectPath(x: number, y: number, w: number, h: number, r: number): Path2D {
  const p = new Path2D();
  p.moveTo(x + r, y);
  p.lineTo(x + w - r, y);
  p.quadraticCurveTo(x + w, y, x + w, y + r);
  p.lineTo(x + w, y + h - r);
  p.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  p.lineTo(x + r, y + h);
  p.quadraticCurveTo(x, y + h, x, y + h - r);
  p.lineTo(x, y + r);
  p.quadraticCurveTo(x, y, x + r, y);
  p.closePath();
  return p;
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

function framePath(shape: string, b: Box): Path2D {
  const p = new Path2D();
  const { x, y, w, h } = b;
  if (shape === 'oval') {
    p.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
  } else if (shape === 'arch') {
    p.moveTo(x, y + h);
    p.lineTo(x, y + w / 2);
    p.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0);
    p.lineTo(x + w, y + h);
    p.closePath();
  } else if (shape === 'pointed') {
    // Peshtoq: Registon shablonidagi ARCH_CLIP bilan bir xil egri
    const s = h * 0.34;
    p.moveTo(x, y + h);
    p.lineTo(x, y + s);
    p.bezierCurveTo(x, y + s * 0.42, x + w * 0.3, y + h * 0.06, x + w / 2, y);
    p.bezierCurveTo(x + w * 0.7, y + h * 0.06, x + w, y + s * 0.42, x + w, y + s);
    p.lineTo(x + w, y + h);
    p.closePath();
  } else {
    return roundRectPath(x, y, w, h, 34);
  }
  return p;
}

const inflate = (b: Box, d: number): Box => ({ x: b.x - d, y: b.y - d, w: b.w + 2 * d, h: b.h + 2 * d });

function heartPath(cx: number, cy: number, s: number): Path2D {
  const p = new Path2D();
  p.moveTo(cx, cy + s * 0.9);
  p.bezierCurveTo(cx - s * 1.25, cy + s * 0.05, cx - s * 0.95, cy - s * 0.95, cx, cy - s * 0.35);
  p.bezierCurveTo(cx + s * 0.95, cy - s * 0.95, cx + s * 1.25, cy + s * 0.05, cx, cy + s * 0.9);
  p.closePath();
  return p;
}

function star8Path(cx: number, cy: number, r: number): Path2D {
  const p = new Path2D();
  for (let i = 0; i < 16; i++) {
    const a = (Math.PI / 8) * i - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * 0.62;
    const px = cx + Math.cos(a) * rr;
    const py = cy + Math.sin(a) * rr;
    if (i === 0) p.moveTo(px, py);
    else p.lineTo(px, py);
  }
  p.closePath();
  return p;
}

function sparklePath(cx: number, cy: number, r: number): Path2D {
  const p = new Path2D();
  const k = r * 0.22;
  p.moveTo(cx, cy - r);
  p.quadraticCurveTo(cx + k, cy - k, cx + r, cy);
  p.quadraticCurveTo(cx + k, cy + k, cx, cy + r);
  p.quadraticCurveTo(cx - k, cy + k, cx - r, cy);
  p.quadraticCurveTo(cx - k, cy - k, cx, cy - r);
  p.closePath();
  return p;
}

function pinPath(cx: number, top: number, s: number): Path2D {
  // 48×60 o'lchamli pin, s — masshtab
  const p = new Path2D();
  const x = (v: number) => cx + (v - 24) * s;
  const y = (v: number) => top + v * s;
  p.moveTo(x(24), y(60));
  p.bezierCurveTo(x(24), y(60), x(0), y(40), x(0), y(24));
  p.bezierCurveTo(x(0), y(10.7), x(10.7), y(0), x(24), y(0));
  p.bezierCurveTo(x(37.3), y(0), x(48), y(10.7), x(48), y(24));
  p.bezierCurveTo(x(48), y(40), x(24), y(60), x(24), y(60));
  p.closePath();
  return p;
}

/** Rasmni (box o'lchamidan ~10% katta tayyorlangan) sekin yaqinlashtirib chizadi. */
function drawCover(ctx: Ctx, img: Image | Canvas, b: Box, zoom: number): void {
  const w = b.w * zoom;
  const h = b.h * zoom;
  ctx.drawImage(img, b.x - (w - b.w) / 2, b.y - (h - b.h) / 2, w, h);
}

function drawImg(ctx: Ctx, img: Image | Canvas | undefined, cx: number, cy: number, w: number, opts: { alpha?: number; rot?: number; flip?: boolean; scale?: number } = {}): void {
  if (!img) return;
  const h = (w * img.height) / img.width;
  ctx.save();
  ctx.globalAlpha *= opts.alpha ?? 1;
  ctx.translate(cx, cy);
  if (opts.rot) ctx.rotate(opts.rot);
  const s = opts.scale ?? 1;
  ctx.scale(opts.flip ? -s : s, s);
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  ctx.restore();
}

function layer(w: number, h: number): { canvas: Canvas; ctx: Ctx } {
  const canvas = createCanvas(Math.ceil(w), Math.ceil(h));
  return { canvas, ctx: canvas.getContext('2d') };
}

/* ---------- reja ---------- */

export async function createPlan(input: VideoInput, load: Loader): Promise<Plan> {
  const theme: Theme = themeFor(input.template);
  const key = THEMES[input.template] ? input.template : 'bog';
  const C = theme.colors;
  const F = theme.fonts;
  const seed = hash(`${input.groomName}|${input.brideName}|${input.date}`);

  // Shablon bezaklari
  const art: Record<string, Image | undefined> = {};
  await Promise.all(
    Object.entries(theme.assets).map(async ([name, spec]: [string, AssetSpec]) => {
      art[name] = (await load({ src: spec.src, width: spec.width, color: spec.color })) ?? undefined;
    })
  );

  // Rasmlar ramka o'lchamidan 10% katta — sekin yaqinlashish uchun zaxira
  const frame = theme.frame.shape;
  const heroBox: Box = frame === 'full' ? { x: 0, y: 0, w: W, h: 1190 } : frame === 'oval' ? { x: 200, y: 330, w: 680, h: 860 } : { x: 190, y: 320, w: 700, h: 880 };
  const venueBox: Box = { x: 110, y: 300, w: 860, h: 640 };
  const ZOOM = 1.1;
  const photo = input.photo ? await load({ src: input.photo, width: Math.round(heroBox.w * ZOOM), height: Math.round(heroBox.h * ZOOM) }) : null;
  const venuePhoto = input.venuePhoto
    ? await load({ src: input.venuePhoto, width: Math.round(venueBox.w * ZOOM), height: Math.round(venueBox.h * ZOOM) })
    : null;

  // O'lchash uchun yordamchi kontekst
  const m = layer(8, 8).ctx;

  const groom = uz(input.groomName);
  const bride = uz(input.brideName);
  const dp = dateParts(input.date);
  const pad2 = (n: number) => String(n).padStart(2, '0');
  const dateLine = dp ? `${pad2(dp.day)} · ${pad2(dp.month)} · ${dp.year}` : input.date;

  /* ---------- fon (bir marta chiziladi) ---------- */

  const bg = layer(W, H);
  paintBackground(bg.ctx);

  function paintBackground(ctx: Ctx): void {
    if (key === 'anor') {
      const g = ctx.createRadialGradient(540, 760, 40, 540, 760, 1500);
      g.addColorStop(0, '#8f2436');
      g.addColorStop(0.55, '#5a1526');
      g.addColorStop(1, '#300a15');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      drawImg(ctx, art.vine, 60, 960, 420, { alpha: 0.16 });
      drawImg(ctx, art.vine, W - 60, 960, 420, { alpha: 0.16, flip: true });
      if (art.band) {
        const bh = (W * art.band.height) / art.band.width;
        ctx.drawImage(art.band, 0, -bh * 0.42, W, bh);
        ctx.drawImage(art.band, 0, H - bh * 0.58, W, bh);
      }
    } else if (key === 'atirgul') {
      const g = ctx.createRadialGradient(540, 620, 60, 540, 620, 1650);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.5, '#fde6ec');
      g.addColorStop(1, '#f3bccb');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      drawImg(ctx, art.branch, 70, 1650, 300, { rot: -0.25, alpha: 0.9 });
      drawImg(ctx, art.branch, W - 70, 330, 300, { rot: Math.PI - 0.25, alpha: 0.9 });
    } else if (key === 'kuz') {
      const g = ctx.createRadialGradient(540, 860, 80, 540, 860, 1500);
      g.addColorStop(0, '#fff6e4');
      g.addColorStop(0.42, '#fbe3b6');
      g.addColorStop(0.75, '#efb875');
      g.addColorStop(1, '#c46f37');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    } else if (key === 'osmon') {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#fbf9f5');
      g.addColorStop(1, '#efebe3');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      grain(ctx, 7);
    } else if (key === 'registon') {
      const g = ctx.createRadialGradient(540, 900, 60, 540, 900, 1500);
      g.addColorStop(0, '#fffaf0');
      g.addColorStop(1, '#efe3cc');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      grain(ctx, 8);
      if (art.band) {
        const bh = 30;
        ctx.drawImage(art.band, 0, 150, W, bh);
        ctx.drawImage(art.band, 0, H - 180, W, bh);
        ctx.fillStyle = C.accent;
        ctx.fillRect(0, 150 - 6, W, 3);
        ctx.fillRect(0, 150 + bh + 3, W, 3);
        ctx.fillRect(0, H - 180 - 6, W, 3);
        ctx.fillRect(0, H - 180 + bh + 3, W, 3);
      }
    } else {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#f7f3eb');
      g.addColorStop(1, '#e9e2d4');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      grain(ctx, 6);
    }
    // Chetlarni biroz qoraytirish
    const v = ctx.createRadialGradient(540, 900, 500, 540, 900, 1400);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, key === 'anor' ? 'rgba(0,0,0,0.35)' : 'rgba(70,40,20,0.10)');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, W, H);
  }

  function grain(ctx: Ctx, strength: number): void {
    const r = rng(seed ^ 0x9e3779b9);
    const img = ctx.getImageData(0, 0, W, H);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const n = (r() - 0.5) * strength;
      d[i] = clamp(d[i] + n, 0, 255);
      d[i + 1] = clamp(d[i + 1] + n, 0, 255);
      d[i + 2] = clamp(d[i + 2] + n, 0, 255);
    }
    ctx.putImageData(img, 0, 0);
  }

  /* ---------- zarrachalar (yaproqlar, barglar, uchqunlar, bulutlar, qushlar) ---------- */

  interface Particle {
    x: number;
    y: number;
    size: number;
    speed: number;
    sway: number;
    freq: number;
    phase: number;
    spin: number;
    variant: number;
  }
  const pr = rng(seed);
  const particleCount = { petals: 15, leaves: 11, sparkles: 26, clouds: 3, birds: 5 }[theme.particles];
  const particles: Particle[] = Array.from({ length: particleCount }, () => ({
    x: pr() * W,
    y: pr() * H,
    size: 0.7 + pr() * 0.6,
    speed: 0.75 + pr() * 0.5,
    sway: 30 + pr() * 60,
    freq: 0.3 + pr() * 0.5,
    phase: pr() * Math.PI * 2,
    spin: (pr() - 0.5) * 1.6,
    variant: Math.floor(pr() * 6),
  }));
  const leafArt = ['leaf1', 'leaf2', 'leaf3', 'leaf4', 'leaf5', 'leaf6'].map((n) => art[n]).filter(Boolean) as Image[];
  const petalColors = key === 'bog' ? ['#ecc9c3', '#f3d9d3', '#e2b4ad'] : ['#f2a9b9', '#f7c4d0', '#ec9fb2'];

  function drawParticles(ctx: Ctx, t: number): void {
    ctx.save();
    if (theme.particles === 'petals') {
      for (const p of particles) {
        const fall = 70 * p.speed;
        const y = ((p.y + fall * t) % (H + 160)) - 80;
        const x = p.x + Math.sin(t * p.freq * 2 + p.phase) * p.sway;
        const s = 17 * p.size;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(p.phase + t * p.spin);
        ctx.scale(0.35 + 0.65 * Math.abs(Math.cos(t * 1.3 * p.freq + p.phase)), 1);
        ctx.globalAlpha = 0.85;
        ctx.fillStyle = petalColors[p.variant % petalColors.length];
        const petal = new Path2D();
        petal.moveTo(0, -s);
        petal.bezierCurveTo(s * 0.9, -s * 0.6, s * 0.7, s * 0.8, 0, s);
        petal.bezierCurveTo(-s * 0.7, s * 0.8, -s * 0.9, -s * 0.6, 0, -s);
        ctx.fill(petal);
        ctx.restore();
      }
    } else if (theme.particles === 'leaves' && leafArt.length) {
      for (const p of particles) {
        const fall = 85 * p.speed;
        const y = ((p.y + fall * t) % (H + 200)) - 100;
        const x = p.x + Math.sin(t * p.freq * 2 + p.phase) * p.sway * 1.3;
        const img = leafArt[p.variant % leafArt.length];
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(p.phase + t * p.spin * 1.4);
        ctx.scale(0.45 + 0.55 * Math.abs(Math.cos(t * p.freq + p.phase)), 1);
        ctx.globalAlpha = 0.92;
        const w = img.width * 0.8 * p.size;
        ctx.drawImage(img, -w / 2, (-w * img.height) / img.width / 2, w, (w * img.height) / img.width);
        ctx.restore();
      }
    } else if (theme.particles === 'sparkles') {
      ctx.fillStyle = '#f6dc9a';
      for (const p of particles) {
        const tw = Math.max(0, Math.sin(t * (0.9 + p.freq * 2) + p.phase)) ** 3;
        if (tw < 0.02) continue;
        const y = ((p.y - 14 * t * p.speed) % H + H) % H;
        ctx.globalAlpha = 0.85 * tw;
        ctx.fill(sparklePath(p.x, y, 7 + 9 * p.size * tw));
      }
    } else if (theme.particles === 'clouds' && art.cloud) {
      // Faqat tepada va eng pastda — matnlar ortida emas
      particles.forEach((p, i) => {
        const y = [300, 1790, 560][i] ?? 300;
        const w = 240 + 140 * p.size;
        const x = ((p.x + 16 * p.speed * t) % (W + w + 200)) - w / 2 - 100;
        drawImg(ctx, art.cloud, x, y, w, { alpha: i === 1 ? 0.45 : 0.6 });
      });
    } else if (theme.particles === 'birds') {
      // Qushlar to'dasi tepada ekrandan sekin o'tib turadi
      ctx.strokeStyle = C.ink;
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      for (let flock = 0; flock < 1; flock++) {
        const period = 12;
        const local = (t + 3) % period;
        const baseX = -150 + (local / period) * (W + 300);
        const baseY = 330;
        particles.forEach((p, i) => {
          const bx = baseX - i * 95 - p.x * 0.05;
          const by = baseY + (i % 2 ? 55 : -15) * p.size + Math.sin(t * 1.4 + p.phase) * 10;
          const flap = Math.sin(t * 9 * p.speed + p.phase);
          const s = 30 * p.size;
          ctx.globalAlpha = 0.55;
          ctx.beginPath();
          ctx.moveTo(bx - s, by - flap * s * 0.5);
          ctx.quadraticCurveTo(bx - s * 0.45, by - s * 0.5 - flap * s * 0.2, bx, by);
          ctx.quadraticCurveTo(bx + s * 0.45, by - s * 0.5 - flap * s * 0.2, bx + s, by - flap * s * 0.5);
          ctx.stroke();
        });
      }
    }
    ctx.restore();
  }

  /* ---------- 1-sahna: rasm va ismlar ---------- */

  const fallbackArt = theme.fallback.kind === 'art' ? art[theme.fallback.asset] : undefined;
  const heroImage: Image | Canvas | null = photo ?? (key === 'osmon' ? skyCanvas() : fallbackArt ?? null);
  const heroMode: 'frame' | 'full' | 'emblem' = heroImage ? (frame === 'full' ? 'full' : 'frame') : 'emblem';

  // Osmon: rasm yo'q bo'lsa tepada bulutli osmon
  function skyCanvas(): Canvas {
    const s = layer(heroBox.w * ZOOM, heroBox.h * ZOOM);
    const g = s.ctx.createLinearGradient(0, 0, 0, s.canvas.height);
    g.addColorStop(0, '#9cc6dc');
    g.addColorStop(0.7, '#d9eaf2');
    g.addColorStop(1, '#f6f3ee');
    s.ctx.fillStyle = g;
    s.ctx.fillRect(0, 0, s.canvas.width, s.canvas.height);
    if (art.cloud) {
      drawImg(s.ctx, art.cloud, 260, 320, 520, { alpha: 0.95 });
      drawImg(s.ctx, art.cloud, 860, 520, 600, { alpha: 0.9 });
      drawImg(s.ctx, art.cloud, 420, 860, 460, { alpha: 0.85 });
    }
    return s.canvas;
  }

  const fullLayer = layer(W, heroBox.h);
  const fullMask = fullLayer.ctx.createLinearGradient(0, heroBox.h - 460, 0, heroBox.h);
  fullMask.addColorStop(0, 'rgba(0,0,0,1)');
  fullMask.addColorStop(1, 'rgba(0,0,0,0)');

  // Ramka soyasi va chiziqlari — oldindan tayyorlanadi
  const heroFrameLayer = heroMode === 'frame' ? buildFrameLayer(heroBox) : null;
  function buildFrameLayer(b: Box): { canvas: Canvas; x: number; y: number } {
    const margin = 90;
    const l = layer(b.w + margin * 2, b.h + margin * 2);
    const local: Box = { x: margin, y: margin, w: b.w, h: b.h };
    const shape = frame === 'full' ? 'rounded' : frame;
    l.ctx.save();
    l.ctx.shadowColor = key === 'anor' ? 'rgba(0,0,0,0.55)' : 'rgba(60,35,20,0.28)';
    l.ctx.shadowBlur = 50;
    l.ctx.shadowOffsetY = 22;
    l.ctx.fillStyle = '#000';
    l.ctx.fill(framePath(shape, local));
    l.ctx.restore();
    // Soyaning ichki qismini o'chiramiz — rasm ustiga tushmasin
    l.ctx.save();
    l.ctx.globalCompositeOperation = 'destination-out';
    l.ctx.fill(framePath(shape, local));
    l.ctx.restore();
    return { canvas: l.canvas, x: b.x - margin, y: b.y - margin };
  }

  function strokeFrame(ctx: Ctx, b: Box, shape: string): void {
    ctx.save();
    ctx.strokeStyle = theme.frame.border;
    ctx.lineWidth = theme.frame.border === '#ffffff' || theme.frame.border === '#fff3dc' ? 12 : 6;
    ctx.stroke(framePath(shape, b));
    ctx.strokeStyle = theme.frame.outer;
    ctx.lineWidth = 2.5;
    ctx.stroke(framePath(shape, inflate(b, 22)));
    ctx.restore();
  }

  const namesSize = 150 * F.namesScale;
  function drawNames(ctx: Ctx, top: number, t: number, start: number, scale = 1): number {
    const size = namesSize * scale;
    const gs = fitSize(m, groom, F.names, size, 940);
    const bs = fitSize(m, bride, F.names, size, 940);
    const s = Math.min(gs, bs);
    const y1 = top + s * 0.82;
    const y2 = y1 + s * 0.66;
    const y3 = y2 + s * 0.8;
    const a1 = ramp(t, start, 1.1);
    const a2 = ramp(t, start + 0.45, 1.0);
    const a3 = ramp(t, start + 0.7, 1.1);
    drawText(ctx, groom, 540, y1 + (1 - a1) * 26, { font: font(F.names, s), color: C.names, alpha: a1 });
    drawText(ctx, '&', 540, y2 + (1 - a2) * 20, { font: font(F.amp, s * 0.48), color: C.accent, alpha: a2 });
    drawText(ctx, bride, 540, y3 + (1 - a3) * 26, { font: font(F.names, s), color: C.names, alpha: a3 });
    return y3 + s * 0.3;
  }

  // Birinchi sahna boshidanoq to'liq ko'rinadi: Telegram birinchi kadrni muqova qiladi,
  // jonlilikni rasmning sekin yaqinlashishi va zarrachalar beradi
  function hero(ctx: Ctx, t: number): void {
    const zoom = 1 + 0.085 * easeInOut(clamp(t / (SCENES.hero[1] + 0.5)));
    const label = uzUpper(input.eventTitle || "Nikoh to'yi");
    const labelFont = font(F.caps, 36);

    if (heroMode === 'full' && heroImage) {
      // Rasm pastki qismi qog'ozga eriydi (shaffoflik niqobi — fon rangiga bog'liq emas)
      const hc = fullLayer.ctx;
      hc.globalCompositeOperation = 'source-over';
      hc.clearRect(0, 0, W, heroBox.h);
      drawCover(hc, heroImage, heroBox, zoom);
      hc.globalCompositeOperation = 'destination-in';
      hc.fillStyle = fullMask;
      hc.fillRect(0, 0, W, heroBox.h);
      hc.globalCompositeOperation = 'source-over';
      ctx.drawImage(fullLayer.canvas, 0, 0);
      const sealIn = ramp(t + 10, 0.2, 0.9);
      drawImg(ctx, art.seal, 540, heroBox.h - 40, 190, { alpha: sealIn, scale: 0.85 + 0.15 * sealIn });
      const end = drawNames(ctx, heroBox.h + 70, t + 10, 0.5);
      drawText(ctx, `${label}  ·  ${dateLine}`, 540, Math.max(end + 40, 1660), { font: font(F.caps, 34), color: C.soft, spacing: 6, alpha: ramp(t + 10, 1.6, 1) });
      return;
    }

    drawText(ctx, label, 540, key === 'registon' ? 236 : 262, { font: labelFont, color: C.soft, spacing: 10 });
    if (key === 'bog') drawImg(ctx, art.arc, 540, 600, 1300, { alpha: 0.34 });

    if (heroMode === 'frame' && heroImage) {
      const fl = heroFrameLayer!;
      if (photo || key !== 'bog') ctx.drawImage(fl.canvas, fl.x, fl.y);
      ctx.save();
      ctx.clip(framePath(frame, heroBox));
      if (!photo && key === 'bog') {
        // Bog' shablonining akvarel juftligi — ramkasiz, fon ustida
        ctx.restore();
        const img = heroImage as Image;
        const h = 900;
        const w = (h * img.width) / img.height;
        ctx.drawImage(img, 540 - (w * zoom) / 2, 300 + h * (1 - zoom), w * zoom, h * zoom);
      } else {
        if (key === 'registon' && !photo) {
          ctx.fillStyle = '#e8d8bb';
          ctx.fillRect(heroBox.x, heroBox.y, heroBox.w, heroBox.h);
        }
        drawCover(ctx, heroImage, heroBox, zoom);
        ctx.restore();
        strokeFrame(ctx, heroBox, frame);
      }
      if (key === 'kuz') drawImg(ctx, art.wreath, 540, heroBox.y + heroBox.h / 2 + 10, heroBox.w * 1.24);
      if (key === 'atirgul') {
        drawImg(ctx, art.cluster, heroBox.x + 40, heroBox.y + heroBox.h - 30, 300, { rot: -0.15 });
      }
      if (key === 'registon') drawImg(ctx, art.star, 540, heroBox.y - 34, 64);
      const end = drawNames(ctx, heroBox.y + heroBox.h + 60, t + 10, 0.4);
      drawText(ctx, dateLine, 540, Math.max(end + 50, 1680), { font: font(F.caps, 40), color: C.soft, spacing: 8, alpha: ramp(t + 10, 1.5, 1) });
      return;
    }

    // Rasm yo'q — markazda shablon belgisi
    const emblem = art[theme.fallback.asset];
    const eIn = ramp(t + 10, 0, 1.2);
    if (emblem) {
      const maxW = key === 'anor' ? 700 : 520;
      drawImg(ctx, emblem, 540, 610, maxW, { alpha: 0.4 + 0.6 * eIn, scale: 0.94 + 0.06 * eIn + 0.03 * Math.sin(t * 0.6) });
    }
    const end = drawNames(ctx, 900, t + 10, 0.4, 1.12);
    const invite = uz(input.inviteText);
    const lines = invite ? wrap(m, invite, font(F.serifItalic, 48), 820).slice(0, 3) : [];
    lines.forEach((line, i) =>
      drawText(ctx, line, 540, end + 70 + i * 64, { font: font(F.serifItalic, 48), color: C.soft, alpha: ramp(t + 10, 1.7 + i * 0.15, 1) })
    );
    drawText(ctx, dateLine, 540, Math.max(end + 110 + lines.length * 64, 1680), { font: font(F.caps, 40), color: C.soft, spacing: 8, alpha: ramp(t + 10, 2.1, 1) });
  }

  /* ---------- 2-sahna: maktub ---------- */

  const letter = buildLetter();
  function buildLetter() {
    const heading = uz(input.greetingHeading);
    let paras = paragraphs(input.greetingMessage);
    if (paras.length === 0 && input.inviteText) paras = [uz(input.inviteText)];
    const cardW = 900;
    const textW = 720;
    let size = 50;
    let lines: { text: string; gap: boolean }[] = [];
    // Uzun matn sig'maguncha shriftni kichraytiramiz
    for (; size >= 36; size -= 2) {
      lines = [];
      paras.forEach((p, i) => {
        wrap(m, p, font(F.serif, size), textW).forEach((text, j) => lines.push({ text, gap: i > 0 && j === 0 }));
      });
      const h = lines.length * size * 1.42;
      if (h <= 820) break;
    }
    if (lines.length * size * 1.42 > 900) lines = lines.slice(0, Math.floor(900 / (size * 1.42)));
    const headingSize = fitSize(m, heading, F.serifItalic, 66, textW);
    const lh = size * 1.42;
    const gaps = lines.filter((l) => l.gap).length * size * 0.5;
    const contentH = (heading ? headingSize * 1.2 + 90 : 0) + lines.length * lh + gaps;
    const padTop = 150;
    const padBottom = 140;
    const cardH = Math.max(900, contentH + padTop + padBottom);
    const cardBox: Box = { x: (W - cardW) / 2, y: 960 - cardH / 2, w: cardW, h: cardH };

    // Karta: soya, qog'oz va bezaklar
    const margin = 120;
    const l = layer(cardW + margin * 2, cardH + margin * 2);
    const local: Box = { x: margin, y: margin, w: cardW, h: cardH };
    const radius = key === 'registon' || key === 'anor' ? 10 : 22;
    const shape = roundRectPath(local.x, local.y, local.w, local.h, radius);
    l.ctx.save();
    l.ctx.shadowColor = key === 'anor' ? 'rgba(0,0,0,0.5)' : 'rgba(80,45,25,0.22)';
    l.ctx.shadowBlur = 60;
    l.ctx.shadowOffsetY = 24;
    l.ctx.fillStyle = C.card;
    l.ctx.fill(shape);
    l.ctx.restore();
    l.ctx.strokeStyle = C.cardLine;
    l.ctx.lineWidth = 2;
    l.ctx.stroke(roundRectPath(local.x + 26, local.y + 26, local.w - 52, local.h - 52, Math.max(4, radius - 10)));
    const cx = local.x + cardW / 2;
    if (key === 'registon' && art.band) {
      l.ctx.save();
      l.ctx.clip(shape);
      l.ctx.drawImage(art.band, local.x, local.y, cardW, 22);
      l.ctx.drawImage(art.band, local.x, local.y + cardH - 22, cardW, 22);
      l.ctx.restore();
      drawImg(l.ctx, art.sprig, local.x + 70, local.y + cardH - 110, 220, { rot: 0.1, alpha: 0.95 });
      drawImg(l.ctx, art.sprig, local.x + cardW - 70, local.y + 110, 220, { rot: Math.PI + 0.1, alpha: 0.95 });
    } else if (key === 'anor') {
      drawImg(l.ctx, art.flower, local.x + 70, local.y + 60, 230, { rot: -0.2 });
      drawImg(l.ctx, art.pomegranate, local.x + cardW - 80, local.y + cardH - 50, 300, { rot: 0.1 });
    } else if (key === 'atirgul') {
      drawImg(l.ctx, art.garland, cx, local.y + 10, 600);
    } else if (key === 'kuz') {
      drawImg(l.ctx, art.sprig, local.x + 30, local.y + 40, 200);
      drawImg(l.ctx, art.sprig, local.x + cardW - 30, local.y + cardH - 40, 200, { rot: Math.PI });
    } else if (key === 'osmon') {
      drawImg(l.ctx, art.seal, cx, local.y + 6, 150);
    } else {
      drawImg(l.ctx, art.arc, cx, local.y + 40, 560, { alpha: 0.5 });
    }
    return { heading, headingSize, lines, size, lh, cardBox, card: l.canvas, margin, padTop };
  }

  function letterScene(ctx: Ctx, t: number): void {
    const L = letter;
    const cardIn = ramp(t, 0, 1.0);
    ctx.save();
    ctx.globalAlpha *= cardIn;
    ctx.drawImage(L.card, L.cardBox.x - L.margin, L.cardBox.y - L.margin + (1 - cardIn) * 40);
    ctx.restore();
    let y = L.cardBox.y + L.padTop;
    if (L.heading) {
      y += L.headingSize;
      drawText(ctx, L.heading, 540, y, { font: font(F.serifItalic, L.headingSize), color: C.cardInk, alpha: ramp(t, 0.5, 0.9) });
      const lineIn = ramp(t, 0.8, 1.0);
      ctx.save();
      ctx.globalAlpha *= lineIn;
      ctx.strokeStyle = C.cardLine;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(540 - 130 * lineIn, y + 46);
      ctx.lineTo(540 + 130 * lineIn, y + 46);
      ctx.stroke();
      ctx.fillStyle = key === 'anor' ? '#c9a227' : C.accent;
      ctx.fill(sparklePath(540, y + 46, 11 * lineIn));
      ctx.restore();
      y += 90 + L.headingSize * 0.2;
    }
    L.lines.forEach((line, i) => {
      if (line.gap) y += L.size * 0.5;
      y += L.lh;
      const a = ramp(t, 1.0 + i * 0.16, 0.8);
      drawText(ctx, line.text, 540, y - L.lh * 0.28 + (1 - a) * 16, { font: font(F.serif, L.size), color: C.cardSoft, alpha: a });
    });
  }

  /* ---------- 3-sahna: sana ---------- */

  function dateScene(ctx: Ctx, t: number): void {
    if (!dp) return;
    const a0 = ramp(t, 0, 0.9);
    drawText(ctx, uzUpper(WEEKDAYS[dp.weekday]), 540, 330 + (1 - a0) * 20, { font: font(F.caps, 42), color: C.accent, spacing: 14, alpha: a0 });

    // Oy | KUN | yil
    const a1 = ramp(t, 0.3, 1.1);
    const daySize = 250;
    drawText(ctx, String(dp.day), 540, 600 + (1 - a1) * 30, { font: font(F.serif.replace('400', '500'), daySize), color: C.ink, alpha: a1 });
    const a2 = ramp(t, 0.6, 1.0);
    const side = font(F.caps, 46);
    for (const [text, x] of [
      [uzUpper(MONTHS[dp.month - 1]), 270],
      [String(dp.year), 810],
    ] as const) {
      drawText(ctx, text, x, 534, { font: side, color: C.ink, spacing: 8, alpha: a2 });
      ctx.save();
      ctx.globalAlpha *= a2;
      ctx.strokeStyle = C.line;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 110, 470);
      ctx.lineTo(x + 110, 470);
      ctx.moveTo(x - 110, 566);
      ctx.lineTo(x + 110, 566);
      ctx.stroke();
      ctx.restore();
    }

    // Kalendar
    const gridX = 160;
    const col = 760 / 7;
    const top = 760;
    const a3 = ramp(t, 1.0, 1.0);
    WEEKDAY_SHORT.forEach((d, i) =>
      drawText(ctx, d, gridX + col * (i + 0.5), top, { font: font(F.caps, 32), color: i >= 5 ? C.accent : C.soft, alpha: a3, spacing: 2 })
    );
    ctx.save();
    ctx.globalAlpha *= a3;
    ctx.strokeStyle = C.line;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(gridX, top + 30);
    ctx.lineTo(gridX + 760, top + 30);
    ctx.stroke();
    ctx.restore();
    const first = (new Date(Date.UTC(dp.year, dp.month - 1, 1)).getUTCDay() + 6) % 7;
    const days = new Date(Date.UTC(dp.year, dp.month, 0)).getUTCDate();
    const rowH = 92;
    let markCenter: [number, number] = [0, 0];
    for (let d = 1; d <= days; d++) {
      const idx = first + d - 1;
      const cx = gridX + col * ((idx % 7) + 0.5);
      const cy = top + 110 + Math.floor(idx / 7) * rowH;
      if (d === dp.day) {
        markCenter = [cx, cy];
        continue;
      }
      const a = ramp(t, 1.2 + idx * 0.022, 0.6);
      drawText(ctx, String(d), cx, cy, { font: font(F.serif, 42), color: C.soft, alpha: a * 0.9 });
    }
    // To'y kuni belgisi
    const [mx, my] = markCenter;
    const pop = ramp(t, 2.2, 0.9);
    if (pop > 0) {
      ctx.save();
      const scale = 0.6 + 0.4 * pop + 0.04 * Math.sin(Math.max(0, t - 3.1) * 3) * pop;
      ctx.translate(mx, my - 14);
      ctx.scale(scale, scale);
      ctx.globalAlpha *= pop;
      ctx.fillStyle = C.mark;
      if (theme.calendarMark === 'heart') ctx.fill(heartPath(0, 4, 50));
      else if (theme.calendarMark === 'star') {
        ctx.fill(star8Path(0, 0, 60));
        ctx.strokeStyle = C.accent;
        ctx.lineWidth = 3;
        ctx.stroke(star8Path(0, 0, 60));
      } else if (theme.calendarMark === 'leaf' && art.leaf1) drawImg(ctx, art.leaf1, 0, 6, 128, { rot: -0.2 });
      else {
        ctx.beginPath();
        ctx.arc(0, 0, 48, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      drawText(ctx, String(dp.day), mx, my, { font: font(F.serif.replace('400', '500'), 44), color: C.markText, alpha: pop });
      if (theme.calendarMark === 'circle') {
        // Chiziq bilan aylana chizilib boriladi
        const draw = ramp(t, 2.4, 1.2);
        ctx.save();
        ctx.strokeStyle = C.accent;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(mx, my - 14, 62, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * draw);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Vaqt
    const rows = Math.ceil((first + days) / 7);
    const timeY = top + 110 + rows * rowH + 70;
    const a4 = ramp(t, 2.8, 1.0);
    drawText(ctx, `Soat ${input.time}`, 540, timeY + (1 - a4) * 20, { font: font(F.serifItalic, 76), color: C.ink, alpha: a4 });
    drawText(ctx, uzUpper(input.eventTitle || "Nikoh to'yi"), 540, timeY + 80, { font: font(F.caps, 34), color: C.soft, spacing: 10, alpha: ramp(t, 3.2, 1) });
  }

  /* ---------- 4-sahna: to'yxona ---------- */

  const venueFrameLayer = venuePhoto ? buildVenueFrame() : null;
  function buildVenueFrame(): { canvas: Canvas; x: number; y: number } {
    const margin = 90;
    const l = layer(venueBox.w + margin * 2, venueBox.h + margin * 2);
    l.ctx.save();
    l.ctx.shadowColor = key === 'anor' ? 'rgba(0,0,0,0.55)' : 'rgba(60,35,20,0.26)';
    l.ctx.shadowBlur = 50;
    l.ctx.shadowOffsetY = 22;
    l.ctx.fillStyle = '#000';
    l.ctx.fill(roundRectPath(margin, margin, venueBox.w, venueBox.h, 30));
    l.ctx.restore();
    return { canvas: l.canvas, x: venueBox.x - margin, y: venueBox.y - margin };
  }

  function venueScene(ctx: Ctx, t: number): void {
    let y: number;
    if (venuePhoto && venueFrameLayer) {
      const a = ramp(t, 0, 1.0);
      ctx.save();
      ctx.globalAlpha *= a;
      ctx.drawImage(venueFrameLayer.canvas, venueFrameLayer.x, venueFrameLayer.y);
      ctx.clip(roundRectPath(venueBox.x, venueBox.y, venueBox.w, venueBox.h, 30));
      drawCover(ctx, venuePhoto, venueBox, 1 + 0.07 * easeInOut(clamp(t / 6.8)));
      ctx.restore();
      ctx.save();
      ctx.globalAlpha *= a;
      ctx.strokeStyle = theme.frame.border;
      ctx.lineWidth = theme.frame.border === '#ffffff' || theme.frame.border === '#fff3dc' ? 10 : 5;
      ctx.stroke(roundRectPath(venueBox.x, venueBox.y, venueBox.w, venueBox.h, 30));
      ctx.restore();
      y = venueBox.y + venueBox.h + 130;
    } else {
      // Xarita belgisi va to'lqinlar
      const a = ramp(t, 0, 0.9);
      const cy = 560;
      for (let i = 0; i < 3; i++) {
        const p = ((t * 0.45 + i / 3) % 1);
        ctx.save();
        ctx.globalAlpha *= a * (1 - p) * 0.55;
        ctx.strokeStyle = C.accent;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(540, cy + 130, 60 + p * 190, (60 + p * 190) * 0.32, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      const bob = Math.sin(t * 2.2) * 8;
      ctx.save();
      ctx.globalAlpha *= a;
      ctx.fillStyle = C.mark;
      ctx.fill(pinPath(540, cy - 120 + bob - (1 - a) * 60, 4.2));
      ctx.fillStyle = C.markText;
      ctx.beginPath();
      ctx.arc(540, cy - 120 + bob - (1 - a) * 60 + 24 * 4.2, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      y = 900;
    }

    drawText(ctx, "TO'YXONA".replace("'", '’'), 540, y, { font: font(F.caps, 38), color: C.accent, spacing: 14, alpha: ramp(t, 0.6, 0.9) });
    const name = uz(input.venueName);
    const nameSize = 84;
    const nameLines = wrap(m, name, font(F.serif.replace('400', '500'), nameSize), 900).slice(0, 2);
    y += 40;
    nameLines.forEach((line, i) => {
      y += nameSize * 1.12;
      const s = fitSize(m, line, F.serif.replace('400', '500'), nameSize, 940);
      const a = ramp(t, 0.9 + i * 0.2, 1.0);
      drawText(ctx, line, 540, y + (1 - a) * 20, { font: font(F.serif.replace('400', '500'), s), color: C.ink, alpha: a });
    });
    const address = uz(input.venueAddress);
    const addrLines = address ? wrap(m, address, font(F.serif, 46), 860).slice(0, 3) : [];
    y += 36;
    addrLines.forEach((line, i) => {
      y += 62;
      drawText(ctx, line, 540, y, { font: font(F.serif, 46), color: C.soft, alpha: ramp(t, 1.5 + i * 0.15, 0.9) });
    });
    const landmark = uz(input.venueLandmark);
    if (landmark) {
      const lines = wrap(m, `Mo‘ljal: ${landmark}`, font(F.serifItalic, 42), 860).slice(0, 2);
      y += 30;
      lines.forEach((line, i) => {
        y += 58;
        drawText(ctx, line, 540, y, { font: font(F.serifItalic, 42), color: C.soft, alpha: ramp(t, 2.0 + i * 0.15, 0.9) });
      });
    }
  }

  /* ---------- 5-sahna: yakun ---------- */

  function finalScene(ctx: Ctx, t: number): void {
    const a0 = ramp(t, 0, 1.0);
    const emblem = key === 'osmon' ? art.seal : key === 'registon' ? art.star : key === 'atirgul' ? art.roseMark : key === 'kuz' ? art.cluster : key === 'anor' ? art.pomegranate : undefined;
    if (emblem) drawImg(ctx, emblem, 540, 470, key === 'registon' ? 110 : key === 'anor' ? 560 : 300, { alpha: a0, scale: 0.9 + 0.1 * a0 });
    else if (key === 'bog') {
      drawImg(ctx, art.arc, 540, 470, 760, { alpha: 0.45 * a0 });
      drawImg(ctx, art.couple, 540, 470, 260, { alpha: a0 });
    }

    const title = 'Sizni kutamiz!';
    const ts = fitSize(m, title, F.names, 150 * F.namesScale, 920);
    const a1 = ramp(t, 0.4, 1.2);
    drawText(ctx, title, 540, 800 + (1 - a1) * 26, { font: font(F.names, ts), color: C.names, alpha: a1 });
    const a2 = ramp(t, 1.0, 1.0);
    drawText(ctx, `${groom} & ${bride}`, 540, 920, { font: font(F.serifItalic, fitSize(m, `${groom} & ${bride}`, F.serifItalic, 58, 900)), color: C.ink, alpha: a2 });
    drawText(ctx, `${dateLine}  ·  ${input.time}`, 540, 1000, { font: font(F.caps, 38), color: C.soft, spacing: 8, alpha: a2 });

    const a3 = ramp(t, 1.6, 1.0);
    const note = 'Manzil xaritasi va javob uchun taklifnomani oching';
    wrap(m, note, font(F.serifItalic, 44), 820).forEach((line, i) =>
      drawText(ctx, line, 540, 1160 + i * 60, { font: font(F.serifItalic, 44), color: C.soft, alpha: a3 })
    );

    // Havola "tugmasi"
    const a4 = ramp(t, 2.0, 1.0);
    const linkFont = '700 {size}px "Manrope"';
    const ls = fitSize(m, input.link, linkFont, 46, 800);
    const lw = measure(m, input.link, font(linkFont, ls)) + 110;
    const pulse = 1 + 0.025 * Math.max(0, Math.sin((t - 3) * 2.4)) * (t > 3 ? 1 : 0);
    ctx.save();
    ctx.globalAlpha *= a4;
    ctx.translate(540, 1330 + (1 - a4) * 30);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = C.pill;
    ctx.fill(roundRectPath(-lw / 2, -60, lw, 120, 60));
    ctx.restore();
    drawText(ctx, input.link, 540, 1330 + (1 - a4) * 30 + ls * 0.36, { font: font(linkFont, ls), color: C.pillText, alpha: a4 });
  }

  /* ---------- sahnalarni yig'ish ---------- */

  const scenes: [readonly [number, number], (ctx: Ctx, t: number) => void][] = [
    [SCENES.hero, hero],
    [SCENES.letter, letterScene],
    [SCENES.date, dateScene],
    [SCENES.venue, venueScene],
    [SCENES.final, finalScene],
  ];

  function draw(ctx: Ctx, t: number): void {
    ctx.globalAlpha = 1;
    ctx.drawImage(bg.canvas, 0, 0);
    drawParticles(ctx, t);
    for (const [[start, end], fn] of scenes) {
      if (t < start - 0.01 || t > end) continue;
      const isLast = end === DURATION;
      const out = isLast ? 1 : clamp((end - t) / 0.7);
      if (out <= 0) continue;
      ctx.save();
      ctx.globalAlpha = easeInOut(out);
      // Chiqib ketayotgan sahna biroz yuqoriga suriladi
      ctx.translate(0, -(1 - out) * 30);
      fn(ctx, t - start);
      ctx.restore();
    }
  }

  return { duration: DURATION, posterTime: 3.6, draw };
}
