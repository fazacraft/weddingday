import fs from 'fs';
import path from 'path';
import express from 'express';
import cors from 'cors';
import authRouter from './routes/auth';
import invitationsRouter from './routes/invitations';
import publicRouter from './routes/public';
import uploadsRouter from './routes/uploads';
import adminRouter from './routes/admin';
import { listActiveMusic } from './controllers/musicController';
import { listShowcase } from './controllers/showcaseController';
import telegramRouter from './routes/telegram';
import { serveUpload } from './storage';
import { createInvitationPageRenderer, inlineJson } from './services/invitationPage';
import { createContentPageRenderer, createLandingPageRenderer, llmsTxt, robotsTxt, sitemapXml } from './services/seo';
import contentRouter from './routes/content';
import { contentRedirect } from './content';
import { listTemplateSettings } from './controllers/templateSettingsController';
import { getTemplateSettings } from './services/templateSettings';
import { errorHandler } from './middleware/errorHandler';

/** Production'da frontend build'i ham shu serverdan beriladi (bitta Render servisi). */
const WEB_DIST = path.resolve(__dirname, '../../frontend/dist');

/** Sayt domen ichidagi yo'lda ham ishlay oladi: BASE_PATH=/erbotayev → beluga.uz/erbotayev */
export const BASE_PATH = (process.env.BASE_PATH ?? '').replace(/\/+$/, '');

/** Saytning tashqi manzili ("https://beluga.uz") — havolalar va canonical uchun. */
function siteOrigin(req: express.Request): string {
  return process.env.PUBLIC_URL?.replace(/\/+$/, '') || `${req.protocol}://${req.get('host')}`;
}

const app = express();
const site = express.Router();

// Render/nginx ortida — haqiqiy protokol va IP X-Forwarded-* dan olinadi
app.set('trust proxy', 1);

app.use(
  cors({
    origin: process.env.FRONTEND_URL ?? 'http://localhost:5173',
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

site.use(express.json({ limit: '200kb' }));

site.use('/api/auth', authRouter);
site.use('/api/invitations', invitationsRouter);
site.use('/api/public', publicRouter);
site.use('/api/uploads', uploadsRouter);
site.use('/api/admin', adminRouter);
site.use('/api/telegram', telegramRouter);
site.get('/api/music', listActiveMusic);
site.get('/api/showcase', listShowcase);
site.get('/api/templates/settings', listTemplateSettings);
// Ma'lumot sahifalari (matn namunalari, maqolalar, shartlar) — content/ papkasidan
site.use('/api/content', contentRouter);
site.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

site.get('/uploads/:name', serveUpload);

site.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

// Qidiruv tizimlari va AI yordamchilar uchun (services/seo.ts)
const seoFiles: Record<string, { type: string; body: (base: string) => string }> = {
  '/robots.txt': { type: 'text/plain', body: (base) => robotsTxt(base, BASE_PATH) },
  '/sitemap.xml': { type: 'application/xml', body: sitemapXml },
  '/llms.txt': { type: 'text/plain', body: llmsTxt },
};
for (const [route, file] of Object.entries(seoFiles)) {
  site.get(route, (req, res) => {
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.type(file.type).send(file.body(`${siteOrigin(req)}${BASE_PATH}`));
  });
}

if (fs.existsSync(WEB_DIST)) {
  const indexHtml = fs.readFileSync(path.join(WEB_DIST, 'index.html'), 'utf8');
  site.use(
    express.static(WEB_DIST, {
      index: false,
      maxAge: '7d',
      setHeaders: (res, filePath) => {
        // Ochiq oynalar yangi deploy'ni shu fayldan biladi
        if (path.basename(filePath) === 'version.json') res.setHeader('Cache-Control', 'no-cache');
        // Vite build fayllari nomida hash bor — o'zgarmaydi
        if (/[\\/]assets[\\/].+-[A-Za-z0-9_-]{8}\.(js|css)$/.test(filePath)) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        }
      },
    })
  );
  // Eski deploy'ning kod fayli so'ralsa — HTML emas, 404 (brauzer xatoni darhol ko'radi)
  site.use('/assets', (_req, res) => {
    res.status(404).end();
  });
  const renderInvitationPage = createInvitationPageRenderer(WEB_DIST, BASE_PATH);
  const renderLandingPage = createLandingPageRenderer(indexHtml, BASE_PATH);
  const renderContentPage = createContentPageRenderer(indexHtml, BASE_PATH);
  // SPA: /feruz-dilfuza, /kabinet va h.k. — marshrutlash React'da. Nashr qilingan
  // taklifnoma sahifasiga ma'lumot, shablon kodi va rasm oldindan qo'shiladi.
  // Bosh sahifaga va ma'lumot sahifalariga (/matnlar, /maqolalar/...) ularning
  // matni qo'shiladi — JS ishlatmaydigan botlar ham o'qisin.
  // Har bir sahifaga admin o'zgartirgan shablon standartlari ham (alohida so'rovsiz).
  site.get('*', async (req, res) => {
    const redirect = contentRedirect(req.path);
    if (redirect) {
      res.redirect(301, `${BASE_PATH}${redirect}`);
      return;
    }
    res.setHeader('Cache-Control', 'no-cache');
    let html = indexHtml;
    let status = 200;
    try {
      const origin = siteOrigin(req);
      // Ma'lumot sahifasi bazaga bog'liq emas — u bo'lsa taklifnoma qidirilmaydi
      const content = req.path === '/' ? null : renderContentPage(req.path, origin);
      if (content) ({ html, status } = content);
      else html = req.path === '/' ? renderLandingPage(origin) : (await renderInvitationPage(req.path, origin)) ?? indexHtml;
      const settings = await getTemplateSettings();
      html = html.replace('</head>', `  <script>window.__TEMPLATE_SETTINGS__=${inlineJson(settings)}</script>\n  </head>`);
    } catch (err) {
      // Baza vaqtincha javob bermasa ham sahifa ochilsin — frontend o'zi so'raydi
      console.warn('Invitation page prerender failed:', (err as Error).message);
    }
    res.status(status).type('html').send(html);
  });
}

app.use(BASE_PATH || '/', site);

// Sayt ichki yo'lda bo'lsa, domen ildizi (beluga.uz/) shu yo'lga yo'naltiriladi
if (BASE_PATH) {
  app.get('/', (_req, res) => res.redirect(302, `${BASE_PATH}/`));
}

app.use(errorHandler);

export default app;
