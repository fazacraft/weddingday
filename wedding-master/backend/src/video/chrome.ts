/*
 * Chromium bilan CDP orqali gaplashadigan kichik klient (--remote-debugging-pipe:
 * ochiq port yo'q, qo'shimcha npm paket ham kerak emas). Faqat video yozish uchun
 * kerakli narsalar: bitta sahifa, skript bajarish, so'rovlarni ushlash, skrinshot.
 */
import { spawn, type ChildProcess } from 'child_process';
import fs from 'fs';
import fsp from 'fs/promises';
import os from 'os';
import path from 'path';
import type { Readable, Writable } from 'stream';

const CANDIDATES = [
  process.env.CHROME_PATH,
  '/usr/bin/chromium-headless-shell',
  '/usr/lib/chromium/chrome-headless-shell',
  '/usr/bin/chromium-browser',
  '/usr/bin/chromium',
  '/usr/bin/google-chrome',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
];

/** O'rnatilgan brauzer; yo'q bo'lsa null (video eski usulda chiziladi). */
export function findChrome(): string | null {
  return CANDIDATES.find((p): p is string => Boolean(p) && fs.existsSync(p as string)) ?? null;
}

type Params = Record<string, unknown>;
type Listener = (params: any) => void;

interface Reply {
  id?: number;
  method?: string;
  params?: unknown;
  result?: any;
  error?: { message: string };
  sessionId?: string;
}

/** Vaqtinchalik brauzer profillari papkasi nomining boshi */
export const PROFILE_PREFIX = 'beluga-chrome-';

const CALL_TIMEOUT_MS = 60_000;

export class Chrome {
  private seq = 0;
  private calls = new Map<number, { resolve: (v: any) => void; reject: (e: Error) => void; timer: NodeJS.Timeout }>();
  private listeners = new Map<string, Listener>();
  private chunks: Buffer[] = [];
  private closed = false;

  private constructor(
    private proc: ChildProcess,
    private profile: string
  ) {
    const out = proc.stdio[4] as Readable;
    out.on('data', (d: Buffer) => this.read(d));
    (proc.stdio[3] as Writable).on('error', () => this.fail('Chromium bilan aloqa uzildi'));
    proc.on('exit', (code, signal) => this.fail(`Chromium to'xtadi (${signal ?? code})`));
    proc.on('error', (err) => this.fail(err.message));
  }

  static async launch(bin: string): Promise<Chrome> {
    const profile = await fsp.mkdtemp(path.join(os.tmpdir(), PROFILE_PREFIX));
    const proc = spawn(
      bin,
      [
        '--headless',
        '--remote-debugging-pipe',
        `--user-data-dir=${profile}`,
        // Konteynerda oddiy foydalanuvchi uchun sandbox yo'q; faqat o'z saytimiz ochiladi (Page.allow)
        '--no-sandbox',
        // GPU'siz server: chizish protsessorda, alohida GPU xotirasi ajratilmaydi
        ...(process.platform === 'linux' ? ['--disable-gpu', '--disable-software-rasterizer', '--disable-dev-shm-usage'] : []),
        '--renderer-process-limit=1',
        '--disable-extensions',
        '--disable-background-networking',
        '--disable-component-update',
        '--disable-default-apps',
        '--disable-sync',
        '--disable-features=Translate,MediaRouter,OptimizationHints,BackForwardCache,site-per-process',
        '--no-first-run',
        '--no-default-browser-check',
        '--mute-audio',
        '--hide-scrollbars',
        '--force-color-profile=srgb',
        'about:blank',
      ],
      { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] }
    );
    return new Chrome(proc, profile);
  }

  private read(data: Buffer): void {
    let rest = data;
    for (let end = rest.indexOf(0); end !== -1; end = rest.indexOf(0)) {
      this.chunks.push(rest.subarray(0, end));
      const text = Buffer.concat(this.chunks).toString('utf8');
      this.chunks = [];
      rest = rest.subarray(end + 1);
      this.dispatch(JSON.parse(text) as Reply);
    }
    if (rest.length) this.chunks.push(rest);
  }

  private dispatch(msg: Reply): void {
    if (msg.id === undefined) {
      if (msg.method) this.listeners.get(`${msg.sessionId ?? ''}:${msg.method}`)?.(msg.params);
      return;
    }
    const call = this.calls.get(msg.id);
    if (!call) return;
    this.calls.delete(msg.id);
    clearTimeout(call.timer);
    if (msg.error) call.reject(new Error(msg.error.message));
    else call.resolve(msg.result);
  }

  private fail(reason: string): void {
    this.closed = true;
    for (const call of this.calls.values()) {
      clearTimeout(call.timer);
      call.reject(new Error(reason));
    }
    this.calls.clear();
  }

  send(method: string, params: Params = {}, sessionId?: string): Promise<any> {
    if (this.closed) return Promise.reject(new Error('Chromium yopilgan'));
    const id = ++this.seq;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.calls.delete(id);
        reject(new Error(`${method}: javob yo'q`));
      }, CALL_TIMEOUT_MS);
      this.calls.set(id, { resolve, reject, timer });
      (this.proc.stdio[3] as Writable).write(`${JSON.stringify({ id, method, params, sessionId })}\0`);
    });
  }

  on(method: string, listener: Listener, sessionId?: string): void {
    this.listeners.set(`${sessionId ?? ''}:${method}`, listener);
  }

  async newPage(width: number, height: number, scale: number, mobile: boolean): Promise<Page> {
    const { targetId } = await this.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await this.send('Target.attachToTarget', { targetId, flatten: true });
    const page = new Page(this, targetId, sessionId);
    await page.send('Page.enable');
    await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile });
    return page;
  }

  async close(): Promise<void> {
    if (!this.closed) {
      const exited = new Promise<void>((resolve) => this.proc.once('exit', () => resolve()));
      this.proc.kill('SIGKILL');
      await exited;
    }
    await fsp.rm(this.profile, { recursive: true, force: true, maxRetries: 3 }).catch(() => {});
  }
}

export interface Intercepted {
  url: string;
  method: string;
}

export class Page {
  constructor(
    private chrome: Chrome,
    private targetId: string,
    private sessionId: string
  ) {}

  send(method: string, params?: Params): Promise<any> {
    return this.chrome.send(method, params, this.sessionId);
  }

  /**
   * Har bir so'rov uchun qaror: true — tarmoqqa, number — shu status bilan bo'sh
   * javob, false — rad. Video yozish hech narsani o'zgartirmasin va begona
   * manzilga chiqmasin.
   */
  async intercept(decide: (req: Intercepted) => boolean | number): Promise<void> {
    this.chrome.on(
      'Fetch.requestPaused',
      (e: { requestId: string; request: Intercepted }) => {
        const verdict = decide(e.request);
        const { requestId } = e;
        const done =
          verdict === true
            ? this.send('Fetch.continueRequest', { requestId })
            : typeof verdict === 'number'
              ? this.send('Fetch.fulfillRequest', {
                  requestId,
                  responseCode: verdict,
                  responseHeaders: [{ name: 'Content-Type', value: 'application/json' }],
                  body: Buffer.from('{}').toString('base64'),
                })
              : this.send('Fetch.failRequest', { requestId, errorReason: 'BlockedByClient' });
        // Sahifa yopilgan yoki so'rov bekor bo'lgan bo'lsa — muhim emas
        done.catch(() => {});
      },
      this.sessionId
    );
    await this.send('Fetch.enable', { patterns: [{ urlPattern: '*' }] });
  }

  async onNewDocument(source: string): Promise<void> {
    await this.send('Page.addScriptToEvaluateOnNewDocument', { source });
  }

  async goto(url: string): Promise<void> {
    const { errorText } = await this.send('Page.navigate', { url });
    if (errorText) throw new Error(`${url}: ${errorText}`);
  }

  async setHtml(html: string): Promise<void> {
    const { frameTree } = await this.send('Page.getFrameTree');
    await this.send('Page.setDocumentContent', { frameId: frameTree.frame.id, html });
  }

  async evaluate<T = void>(expression: string): Promise<T> {
    const { result, exceptionDetails } = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value as T;
  }

  async transparent(): Promise<void> {
    await this.send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
  }

  async screenshot(opts: { format: 'jpeg'; quality: number } | { format: 'png' }, clip?: { width: number; height: number }): Promise<Buffer> {
    const { data } = await this.send('Page.captureScreenshot', {
      ...opts,
      optimizeForSpeed: true,
      ...(clip ? { clip: { x: 0, y: 0, scale: 1, ...clip } } : {}),
    });
    return Buffer.from(data as string, 'base64');
  }

  async close(): Promise<void> {
    await this.chrome.send('Target.closeTarget', { targetId: this.targetId }).catch(() => {});
  }
}
