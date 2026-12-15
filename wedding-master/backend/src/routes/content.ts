import { Router } from 'express';
import { getContentPage } from '../content';

/*
 * GET /api/content/<sahifa yo'li> — ma'lumot sahifasining JSON'i, masalan
 * /api/content/maqolalar/taklifnoma-matni-yozish. Server HTML'ga qo'shadigan
 * window.__PAGE__ bilan aynan bir xil; React sahifa almashganda shundan oladi.
 */

const router = Router();

const BASE_PATH = (process.env.BASE_PATH ?? '').replace(/\/+$/, '');

router.get('*', (req, res) => {
  const origin = process.env.PUBLIC_URL?.replace(/\/+$/, '') || `${req.protocol}://${req.get('host')}`;
  const host = `${origin}${BASE_PATH}`.replace(/^https?:\/\//, '');
  const page = getContentPage(req.path, { host });
  if (!page) {
    res.status(404).json({ error: 'Sahifa topilmadi' });
    return;
  }
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.json(page);
});

export default router;
