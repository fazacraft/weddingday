/*
 * Video tayyorlovchi alohida jarayon (child_process.fork). Asosiy server
 * kadr chizish paytida bloklanib qolmasligi va xotira muammosi bo'lsa faqat
 * shu jarayon o'lishi uchun. Kadrlar xom RGBA holida ffmpeg'ga uzatiladi.
 *
 * Kiruvchi xabar: WorkerJob. Chiquvchi: { type: 'progress', value } |
 * { type: 'done' } | { type: 'error', message }.
 */
import { spawn, execFile } from 'child_process';
import fs from 'fs';
import fsp from 'fs/promises';
import os from 'os';
import sharp from 'sharp';
import { createCanvas } from '@napi-rs/canvas';
import { createPlan, FPS, H, W, type VideoInput } from './renderer';
import { createLoader, registerFonts } from './assets';
import { composeArgs, filmSite, SITE_FPS, type SiteInput } from './siteRecorder';

export interface WorkerJob {
  input: VideoInput;
  /** Berilsa, video haqiqiy sahifadan yozib olinadi; xato bo'lsa input bo'yicha chiziladi */
  site: SiteInput | null;
  /** Diskdagi musiqa fayli; null — ovozsiz (jim audio yo'lak) */
  music: string | null;
  web: string;
  /** Vaqtinchalik chiqish fayllari — muvaffaqiyatda chaqiruvchi ko'chiradi */
  output: string;
  poster: string;
}

type Message = { type: 'progress'; value: number } | { type: 'done' } | { type: 'error'; message: string };

function send(msg: Message): Promise<void> {
  return new Promise((resolve) => {
    if (!process.send) return resolve();
    process.send(msg, () => resolve());
  });
}

function probeDuration(file: string): Promise<number> {
  return new Promise((resolve) => {
    execFile(
      'ffprobe',
      ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', file],
      { timeout: 20_000 },
      (err, stdout) => resolve(err ? 0 : Number(stdout.trim()) || 0)
    );
  });
}

/** Musiqa: boshida yumshoq kirish, oxirida so'nish; qisqa kuy ulanish joyi silliq takrorlanadi. */
async function audioArgs(music: string | null, duration: number, first = 1): Promise<{ inputs: string[]; filter: string }> {
  const fadeOut = `afade=t=out:st=${(duration - 3).toFixed(2)}:d=3`;
  if (!music) {
    return { inputs: ['-f', 'lavfi', '-t', duration.toFixed(2), '-i', 'anullsrc=r=44100:cl=stereo'], filter: `[${first}:a]anull[a]` };
  }
  const len = await probeDuration(music);
  const XF = 2.5;
  if (len >= duration + 0.5 || len <= XF + 2) {
    // Yetarlicha uzun (yoki juda qisqa — oddiy takror)
    const loop = len > 0 && len < duration ? ['-stream_loop', '-1'] : [];
    return {
      inputs: [...loop, '-i', music],
      filter: `[${first}:a]atrim=0:${duration.toFixed(2)},asetpts=PTS-STARTPTS,aresample=44100,afade=t=in:st=0:d=0.6,${fadeOut}[a]`,
    };
  }
  const copies = Math.min(8, Math.max(2, Math.ceil((duration + 0.5 - XF) / (len - XF))));
  const inputs: string[] = [];
  for (let i = 0; i < copies; i++) inputs.push('-i', music);
  let chain = '';
  let prev = `[${first}:a]`;
  for (let i = 1; i < copies; i++) {
    const out = `[x${i}]`;
    chain += `${prev}[${i + first}:a]acrossfade=d=${XF}${out};`;
    prev = out;
  }
  return {
    inputs,
    filter: `${chain}${prev}atrim=0:${duration.toFixed(2)},asetpts=PTS-STARTPTS,aresample=44100,afade=t=in:st=0:d=0.6,${fadeOut}[a]`,
  };
}

const VIDEO_COLORS = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv'];
// 1 GB xotirali server: oldinga qarash va B-kadrlar qisqa — ffmpeg ~240 MB o'rniga ~145 MB
// (o'lchangan; fayl hajmi deyarli o'zgarmaydi, sahnalar asosan sokin)
const LOW_MEMORY = ['-threads', '2', '-filter_threads', '1', '-x264-params', 'rc-lookahead=3:bframes=1:ref=1:sliced-threads=1'];

function ffmpeg(args: string[], onTime?: (seconds: number) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const ff = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: ['ignore', 'pipe', 'pipe'] });
    let stderr = '';
    ff.stdout.on('data', (d: Buffer) => {
      const us = /out_time_us=(\d+)/.exec(d.toString());
      if (us) onTime?.(Number(us[1]) / 1e6);
    });
    ff.stderr.on('data', (d: Buffer) => {
      stderr = (stderr + d.toString()).slice(-2000);
    });
    ff.on('error', reject);
    ff.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg ${code}: ${stderr.trim() || 'xato'}`))));
  });
}

/** Taklifnomaning o'z sahifasidan video (siteRecorder). */
async function runSite(job: WorkerJob, site: SiteInput): Promise<void> {
  // Vaqtning ~80 foizi kadr olishga, qolgani yig'ishga ketadi
  const film = await filmSite(site, job.web, (value) => send({ type: 'progress', value: value * 0.8 }));
  try {
    const { inputs, filter, music } = composeArgs(film);
    const audio = await audioArgs(job.music, film.duration - film.musicAt, music);
    const delay = Math.round(film.musicAt * 1000);
    await ffmpeg(
      [
        '-progress', 'pipe:1',
        ...inputs, ...audio.inputs,
        '-filter_complex', `${filter};${audio.filter.replace(/\[a\]$/, '[m]')};[m]adelay=${delay}:all=1[a]`,
        '-map', '[v]', '-map', '[a]', '-r', String(SITE_FPS),
        '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-profile:v', 'high', '-level:v', '4.2',
        ...VIDEO_COLORS, ...LOW_MEMORY,
        '-c:a', 'aac', '-b:a', '160k', '-ac', '2',
        '-t', film.duration.toFixed(2), '-movflags', '+faststart', '-f', 'mp4', job.output,
      ],
      (seconds) => void send({ type: 'progress', value: 0.8 + 0.19 * Math.min(1, seconds / film.duration) })
    );
    await ffmpeg([
      '-ss', film.posterAt.toFixed(2), '-i', job.output, '-frames:v', '1', '-vf', `scale=${W / 2}:${H / 2}`, '-q:v', '3', '-f', 'mjpeg', job.poster,
    ]);
  } finally {
    await fsp.rm(film.dir, { recursive: true, force: true });
  }
}

async function run(job: WorkerJob): Promise<void> {
  if (job.site) {
    try {
      return await runSite(job, job.site);
    } catch (err) {
      console.error("Sahifadan video olinmadi, eski usulda chiziladi:", (err as Error).message);
    }
  }
  await drawVideo(job);
}

/** Canvas'da chizilgan video: brauzer yo'q yoki sahifadan yozish xato bergandagi zaxira yo'l. */
async function drawVideo(job: WorkerJob): Promise<void> {
  // Rasmlar bir marta tayyorlanadi — libvips keshi kerak emas
  sharp.cache(false);
  sharp.concurrency(1);
  registerFonts();
  const plan = await createPlan(job.input, createLoader(job.web));
  const total = Math.round(plan.duration * FPS);
  const audio = await audioArgs(job.music, plan.duration);

  const args = [
    '-hide_banner', '-loglevel', 'error', '-y',
    // Kirish navbati kichik: har bir xom kadr 8 MB
    '-thread_queue_size', '2', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', 'pipe:0',
    ...audio.inputs,
    '-filter_complex', `[0:v]scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[v];${audio.filter}`,
    '-map', '[v]', '-map', '[a]',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-profile:v', 'high', '-level:v', '4.2',
    ...VIDEO_COLORS,
    ...LOW_MEMORY,
    '-c:a', 'aac', '-b:a', '160k', '-ac', '2',
    '-t', plan.duration.toFixed(2),
    '-movflags', '+faststart',
    '-f', 'mp4', job.output,
  ];
  const ff = spawn('ffmpeg', args, { stdio: ['pipe', 'ignore', 'pipe'] });
  if (ff.pid) {
    try {
      os.setPriority(ff.pid, 15);
    } catch {
      /* ustuvorlikni o'zgartirib bo'lmasa ham ishlayveradi */
    }
  }
  let stderr = '';
  ff.stderr.on('data', (d: Buffer) => {
    stderr = (stderr + d.toString()).slice(-2000);
  });
  const exited = new Promise<number>((resolve) => ff.on('close', (code) => resolve(code ?? 1)));
  let broken = false;
  ff.stdin.on('error', () => {
    broken = true;
  });

  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  const posterFrame = Math.round(plan.posterTime * FPS);
  for (let f = 0; f < total && !broken; f++) {
    plan.draw(ctx, f / FPS);
    if (f === posterFrame) {
      const small = createCanvas(W / 2, H / 2);
      small.getContext('2d').drawImage(canvas, 0, 0, W / 2, H / 2);
      await fsp.writeFile(job.poster, await small.encode('jpeg', 82));
    }
    if (!ff.stdin.write(canvas.data())) {
      await new Promise<void>((resolve) => {
        const done = () => {
          ff.stdin.off('drain', done);
          ff.stdin.off('close', done);
          resolve();
        };
        ff.stdin.on('drain', done);
        ff.stdin.on('close', done);
      });
    }
    if (f % 15 === 0) await send({ type: 'progress', value: f / total });
    // canvas.data() har kadrda 8 MB'lik nusxa beradi; uni bo'shatuvchi finalizer faqat
    // event loop'da ishlaydi — har kadrdan keyin navbat beramiz (fork --expose-gc bilan)
    (globalThis as { gc?: () => void }).gc?.();
    await new Promise((resolve) => setImmediate(resolve));
  }
  ff.stdin.end();
  const code = await exited;
  if (code !== 0) throw new Error(`ffmpeg ${code}: ${stderr.trim() || 'xato'}`);
}

if (require.main === module) {
  try {
    os.setPriority(15);
  } catch {
    /* e'tiborsiz */
  }
  // Xotira tugasa yadro saytni emas, shu jarayonni (va uning Chromium/ffmpeg'ini) to'xtatsin
  if (process.platform === 'linux') {
    try {
      fs.writeFileSync('/proc/self/oom_score_adj', '800');
    } catch {
      /* e'tiborsiz */
    }
  }
  process.once('message', (job: WorkerJob) => {
    run(job)
      .then(() => send({ type: 'done' }))
      .catch((err: Error) => send({ type: 'error', message: err.message }))
      .finally(() => process.exit(0));
  });
}
