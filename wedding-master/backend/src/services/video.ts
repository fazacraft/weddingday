import crypto from 'crypto';
import { fork } from 'child_process';
import fs from 'fs';
import fsp from 'fs/promises';
import os from 'os';
import path from 'path';
import { publicInvitation, type IInvitation } from '../models/Invitation';
import { JWT_SECRET } from '../middleware/auth';
import { localUploadPath } from '../storage';
import { getTemplateSettings } from './templateSettings';
import { RENDERER_VERSION, type VideoInput } from '../video/renderer';
import { resolveAsset, webDir } from '../video/assets';
import { findChrome } from '../video/chrome';
import type { SiteInput } from '../video/siteRecorder';
import { SITE_SCENARIOS } from '../video/siteScenes';
import type { WorkerJob } from '../video/worker';

/*
 * Video taklifnoma (MP4, 1080×1920): egasi kabinetdan so'raydi, server alohida
 * jarayonda tayyorlaydi. 1 GB xotirali serverda bir vaqtda bittadan; qolganlari
 * navbatda. Tayyor video diskda keshlanadi — nomi ma'lumotlardan hisoblanadi,
 * shuning uchun taklifnoma o'zgarmaguncha qayta tayyorlanmaydi.
 *
 * Ikki usul: SITE_SCENARIOS'dagi shablonlar haqiqiy sahifadan yozib olinadi
 * (Chromium, siteRecorder.ts), qolganlari canvas'da chiziladi (renderer.ts).
 */

const VIDEO_DIR =
  process.env.VIDEO_CACHE_DIR ||
  (process.env.UPLOAD_CACHE_DIR ? path.join(path.dirname(process.env.UPLOAD_CACHE_DIR), 'videos') : path.join(os.tmpdir(), 'beluga-videos'));
const MAX_QUEUE = 8;
const JOB_TIMEOUT_MS = 8 * 60_000;
/** Sahifadan yozish sekinroq (har kadr brauzerda chiziladi), xato bo'lsa canvas'ga ham vaqt qoladi */
const SITE_JOB_TIMEOUT_MS = 25 * 60_000;
/** Sahifa videosi o'zgarsa oshiriladi (RENDERER_VERSION kabi, lekin faqat SITE_SCENARIOS uchun) */
const SITE_VERSION = 1;
const CHROME = findChrome();
/** Worker saytni shu jarayonning o'zidan ochadi; lokalda frontend Vite'da turadi. */
const SITE_URL =
  process.env.VIDEO_SITE_URL ||
  (process.env.NODE_ENV === 'production'
    ? `http://127.0.0.1:${process.env.PORT ?? 5000}${(process.env.BASE_PATH ?? '').replace(/\/+$/, '')}`
    : 'http://localhost:5173');

/** Xato holati shuncha vaqt ko'rsatiladi, keyin "yo'q" bo'lib qoladi (qayta urinish mumkin) */
const ERROR_TTL_MS = 10 * 60_000;

/** Shablonning o'z musiqasi (frontend registry'dagi defaultMusic bilan bir xil). */
const DEFAULT_MUSIC: Record<string, string> = {
  bog: '/leberch-invitation-wedding-375839.mp3',
  anor: '/templates/anor/music.mp3',
  atirgul: '/leberch-invitation-wedding-375839.mp3',
  kuz: '/leberch-invitation-wedding-375839.mp3',
  osmon: '/templates/osmon/music.mp3',
  registon: '/leberch-invitation-wedding-375839.mp3',
  yasmin: '/templates/yasmin/music.mp3',
};

try {
  fs.mkdirSync(VIDEO_DIR, { recursive: true });
} catch (err) {
  console.warn(`Video cache disabled (${VIDEO_DIR}):`, (err as Error).message);
}

export type VideoState = 'none' | 'queued' | 'rendering' | 'ready' | 'error';

export interface VideoStatus {
  state: VideoState;
  /** 0–1, faqat rendering paytida */
  progress?: number;
  /** Navbatdagi o'rni (1 — keyingisi) */
  position?: number;
  url?: string;
  poster?: string;
  error?: string;
}

interface Job {
  id: string;
  base: string;
  job: WorkerJob;
  state: 'queued' | 'rendering' | 'error';
  progress: number;
  error?: string;
  finishedAt?: number;
}

const jobs = new Map<string, Job>();
const queue: string[] = [];
let running: string | null = null;

/** /uploads/<nom> yoki shablonning ochiq fayli → diskdagi yo'l. */
async function localFile(url: string | undefined): Promise<string | null> {
  if (!url) return null;
  if (url.startsWith('/uploads/')) return localUploadPath(url.slice('/uploads/'.length));
  if (url.startsWith('/')) {
    try {
      const file = resolveAsset(`web:${url}`);
      return fs.existsSync(file) ? file : null;
    } catch {
      return null;
    }
  }
  return null;
}

function siteHost(): string {
  const url = process.env.PUBLIC_URL;
  if (url) {
    try {
      return new URL(url).host;
    } catch {
      /* pastdagi standart */
    }
  }
  return 'beluga.uz';
}

interface Prepared {
  base: string;
  job: Omit<WorkerJob, 'output' | 'poster'>;
}

/** Sahifadan yozib olinadigan shablon bo'lsa — sahifa ma'lumoti; aks holda null (canvas). */
function siteInput(inv: IInvitation, text: SiteInput['text']): SiteInput | null {
  if (!CHROME || !SITE_SCENARIOS[inv.template]) return null;
  return {
    chrome: CHROME,
    base: SITE_URL,
    invitation: {
      ...publicInvitation(inv),
      status: 'published',
      // Videoda bosib bo'lmaydigan formalar va karta raqami ko'rsatilmaydi
      cardNumber: '',
      cardHolder: '',
      features: { wishes: false, rsvp: false, gift: false },
    },
    text,
  };
}

/** Video uchun ma'lumot va kesh nomi (fayllar diskka hali kerak bo'lmasa ham yuklanmaydi). */
function describe(inv: IInvitation, musicUrl: string) {
  // Osmon'da birinchi ekran — muqova rasmi, boshqalarida juftlik rasmi
  const hero =
    inv.template === 'osmon' ? inv.coverPhoto || inv.couplePhoto || inv.gallery[0] : inv.couplePhoto || inv.coverPhoto || inv.gallery[0];
  const fields = {
    template: inv.template,
    groomName: inv.groomName,
    brideName: inv.brideName,
    eventTitle: inv.eventTitle,
    inviteText: inv.inviteText,
    greetingHeading: inv.greetingHeading,
    greetingMessage: inv.greetingMessage,
    date: inv.date,
    time: inv.time,
    venueName: inv.venueName,
    venueAddress: inv.venueAddress,
    venueLandmark: inv.venueLandmark,
    link: `${siteHost()}/${inv.slug}`,
  };
  const site = siteInput(inv, fields);
  const key = JSON.stringify({
    v: RENDERER_VERSION,
    ...fields,
    hero: hero || '',
    venue: inv.venuePhoto || '',
    music: musicUrl,
    ...(site ? { site: SITE_VERSION, invitation: site.invitation } : {}),
  });
  const digest = crypto.createHmac('sha256', JWT_SECRET).update(key).digest('hex').slice(0, 20);
  return { fields, hero, site, base: `${String(inv._id)}-${digest}` };
}

async function musicFor(inv: IInvitation): Promise<string> {
  if (inv.musicUrl) return inv.musicUrl;
  const settings = await getTemplateSettings();
  return settings[inv.template]?.music || DEFAULT_MUSIC[inv.template] || DEFAULT_MUSIC.bog;
}

async function prepare(inv: IInvitation): Promise<Prepared> {
  const musicUrl = await musicFor(inv);
  const { fields, hero, site, base } = describe(inv, musicUrl);
  const [photo, venuePhoto, music] = await Promise.all([localFile(hero), localFile(inv.venuePhoto), localFile(musicUrl)]);
  const input: VideoInput = { ...fields, photo, venuePhoto };
  return { base, job: { input, site, music, web: webDir() } };
}

const filePath = (base: string, ext: 'mp4' | 'jpg') => path.join(VIDEO_DIR, `${base}.${ext}`);
const publicUrl = (base: string, ext: 'mp4' | 'jpg') => `/api/invitations/video/${base}.${ext}`;

function readyStatus(base: string): VideoStatus {
  return { state: 'ready', url: publicUrl(base, 'mp4'), poster: publicUrl(base, 'jpg') };
}

function jobStatus(job: Job): VideoStatus {
  if (job.state === 'error') return { state: 'error', error: job.error };
  if (job.state === 'rendering') return { state: 'rendering', progress: job.progress };
  return { state: 'queued', position: queue.indexOf(job.id) + 1 };
}

function activeJob(id: string): Job | undefined {
  const job = jobs.get(id);
  if (job?.state === 'error' && Date.now() - (job.finishedAt ?? 0) > ERROR_TTL_MS) {
    jobs.delete(id);
    return undefined;
  }
  return job;
}

export async function videoStatus(inv: IInvitation): Promise<VideoStatus> {
  const { base } = describe(inv, await musicFor(inv));
  if (fs.existsSync(filePath(base, 'mp4'))) return readyStatus(base);
  const job = activeJob(String(inv._id));
  // Taklifnoma o'zgargan bo'lsa, eski ish/xato endi tegishli emas
  if (job && job.base === base) return jobStatus(job);
  return { state: 'none' };
}

export class QueueFullError extends Error {}

/** Video yo'q bo'lsa navbatga qo'yadi va holatni qaytaradi. */
export async function requestVideo(inv: IInvitation): Promise<VideoStatus> {
  const id = String(inv._id);
  const prepared = await prepare(inv);
  if (fs.existsSync(filePath(prepared.base, 'mp4'))) return readyStatus(prepared.base);
  const existing = activeJob(id);
  if (existing && existing.base === prepared.base && existing.state !== 'error') return jobStatus(existing);
  // Eskirgan ma'lumot bilan tayyorlanayotgan bo'lsa — u tugaydi, yangisi navbatdan keyin boshlanadi
  if (queue.length >= MAX_QUEUE) throw new QueueFullError();

  const job: Job = {
    id,
    base: prepared.base,
    job: { ...prepared.job, output: '', poster: '' },
    state: 'queued',
    progress: 0,
  };
  jobs.set(id, job);
  if (!queue.includes(id)) queue.push(id);
  void pump();
  return jobStatus(job);
}

async function pump(): Promise<void> {
  if (running) return;
  const id = queue.shift();
  if (!id) return;
  const job = jobs.get(id);
  if (!job) return void pump();
  running = id;
  job.state = 'rendering';
  try {
    await render(job);
    if (jobs.get(id) === job) jobs.delete(id);
    await removeOld(id, job.base);
  } catch (err) {
    console.error(`video ${id}:`, (err as Error).message);
    job.state = 'error';
    job.error = "Videoni tayyorlab bo'lmadi. Birozdan keyin qayta urinib ko'ring.";
    job.finishedAt = Date.now();
  } finally {
    running = null;
    void pump();
  }
}

function render(job: Job): Promise<void> {
  const tmp = `${job.base}.${process.pid}.${crypto.randomUUID()}`;
  const output = path.join(VIDEO_DIR, `${tmp}.mp4.tmp`);
  const poster = path.join(VIDEO_DIR, `${tmp}.jpg.tmp`);
  const base = job.base;
  const dev = __filename.endsWith('.ts');
  const worker = path.join(__dirname, '..', 'video', dev ? 'worker.ts' : 'worker.js');
  return new Promise<void>((resolve, reject) => {
    const child = fork(worker, [], {
      // --expose-gc: worker har kadrdan keyin xom kadr nusxasini bo'shatadi
      execArgv: dev ? ['-r', 'ts-node/register/transpile-only', '--expose-gc'] : ['--expose-gc'],
      stdio: ['ignore', 'inherit', 'inherit', 'ipc'],
    });
    let settled = false;
    const finish = (err?: Error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (!err) {
        Promise.all([fsp.rename(output, filePath(base, 'mp4')), fsp.rename(poster, filePath(base, 'jpg'))])
          .then(() => resolve())
          .catch(reject);
        return;
      }
      child.kill('SIGKILL');
      void fsp.rm(output, { force: true });
      void fsp.rm(poster, { force: true });
      reject(err);
    };
    const timer = setTimeout(() => finish(new Error('timeout')), job.job.site ? SITE_JOB_TIMEOUT_MS : JOB_TIMEOUT_MS);
    child.on('message', (msg: { type: string; value?: number; message?: string }) => {
      if (msg.type === 'progress') job.progress = msg.value ?? job.progress;
      else if (msg.type === 'done') finish();
      else if (msg.type === 'error') finish(new Error(msg.message));
    });
    child.on('exit', (code) => finish(code === 0 ? undefined : new Error(`worker exit ${code}`)));
    child.on('error', (err) => finish(err));
    child.send({ ...job.job, output, poster } satisfies WorkerJob);
  });
}

/** Shu taklifnomaning eski videolari (ma'lumot o'zgargan) va yarim qolgan fayllar. */
async function removeOld(id: string, keep: string): Promise<void> {
  const files = await fsp.readdir(VIDEO_DIR).catch(() => [] as string[]);
  await Promise.all(
    files
      .filter((f) => f.startsWith(`${id}-`) && !f.startsWith(`${keep}.`))
      .map((f) => fsp.rm(path.join(VIDEO_DIR, f), { force: true }).catch(() => {}))
  );
}

/** Taklifnoma o'chirilganda. */
export async function deleteVideos(id: string): Promise<void> {
  queue.splice(0, queue.length, ...queue.filter((q) => q !== id));
  if (running !== id) jobs.delete(id);
  await removeOld(id, '\0');
}

const NAME_RE = /^([a-f0-9]{24})-([a-f0-9]{20})\.(mp4|jpg)$/;

/** Tayyor video/muqova fayli; null — noto'g'ri nom yoki fayl yo'q. */
export function videoFile(name: string): { file: string; type: string } | null {
  const m = NAME_RE.exec(name);
  if (!m) return null;
  const file = path.join(VIDEO_DIR, name);
  if (!fs.existsSync(file)) return null;
  return { file, type: m[3] === 'mp4' ? 'video/mp4' : 'image/jpeg' };
}
