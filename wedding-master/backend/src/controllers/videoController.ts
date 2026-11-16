import { NextFunction, Request, Response } from 'express';
import { isValidObjectId } from 'mongoose';
import { Invitation, type IInvitation } from '../models/Invitation';
import type { AuthedRequest } from '../middleware/auth';
import { QueueFullError, requestVideo, videoFile, videoStatus } from '../services/video';

async function ownedForVideo(req: AuthedRequest, res: Response): Promise<IInvitation | null> {
  const { id } = req.params;
  const inv = isValidObjectId(id) ? await Invitation.findOne({ _id: id, owner: req.userId }) : null;
  if (!inv) {
    res.status(404).json({ error: 'Taklifnoma topilmadi' });
    return null;
  }
  // Video — to'langan xizmatning bir qismi: havola ko'rinadigan taklifnomalar uchun
  if (inv.status !== 'published' && inv.review !== 'approved') {
    res.status(403).json({ error: "Video taklifnoma to'lov tasdiqlangach tayyorlanadi" });
    return null;
  }
  return inv;
}

/** GET /api/invitations/:id/video — holat (tayyor bo'lsa havolasi bilan). */
export async function getVideo(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const inv = await ownedForVideo(req, res);
    if (!inv) return;
    res.json(await videoStatus(inv));
  } catch (err) {
    next(err);
  }
}

/** POST /api/invitations/:id/video — tayyorlashni boshlaydi (yoki tayyorini qaytaradi). */
export async function createVideo(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const inv = await ownedForVideo(req, res);
    if (!inv) return;
    res.json(await requestVideo(inv));
  } catch (err) {
    if (err instanceof QueueFullError) {
      res.status(503).json({ error: "Hozir navbat band. Bir necha daqiqadan so'ng qayta urinib ko'ring." });
      return;
    }
    next(err);
  }
}

/**
 * GET /api/invitations/video/:name — tayyor MP4 yoki muqova. Nomida maxfiy kalit
 * bor (taxmin qilib bo'lmaydi) va mazmuni o'zgarmaydi — uzoq keshlanadi.
 * ?dl=<nom> — "yuklab olish" sifatida beriladi.
 */
export function serveVideo(req: Request, res: Response, next: NextFunction): void {
  const found = videoFile(String(req.params.name));
  if (!found) {
    res.status(404).end();
    return;
  }
  const dl = typeof req.query.dl === 'string' ? req.query.dl.replace(/[^a-z0-9-]/gi, '').slice(0, 60) : '';
  if (dl) res.setHeader('Content-Disposition', `attachment; filename="${dl}-taklifnoma.mp4"`);
  res.setHeader('Content-Type', found.type);
  res.sendFile(found.file, { maxAge: '365d', immutable: true }, (err?: NodeJS.ErrnoException) => {
    if (!err || res.headersSent) return;
    if (err.code === 'ENOENT') res.status(404).end();
    else next(err);
  });
}
