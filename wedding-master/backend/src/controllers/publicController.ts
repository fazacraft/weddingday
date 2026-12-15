import { Response, NextFunction } from 'express';
import { Types } from 'mongoose';
import { Invitation, IInvitation, publicInvitation } from '../models/Invitation';
import { Wish } from '../models/Wish';
import { Rsvp } from '../models/Rsvp';
import { Guest, GUEST_CODE_RE } from '../models/Guest';
import { AuthedRequest } from '../middleware/auth';
import { User, isAdminEmail } from '../models/User';
import { emitWishCreated } from '../socket';
import { getPublicWishes, getPublishedSnapshot } from '../services/publicInvitations';
import { isPreviewKey } from '../services/previewKey';
import { TRIAL_DEVICE_LIMIT } from '../services/business';
import { notifyRsvp, notifyTrialFull, notifyWish } from '../services/ownerNotify';

/** Mehmon brauzerining tasodifiy id'si (frontend lib/visitor.ts, "X-Visitor" sarlavhasi). */
function visitorId(req: AuthedRequest): string | null {
  const raw = req.get('X-Visitor') ?? '';
  return /^[A-Za-z0-9_-]{8,64}$/.test(raw) ? raw : null;
}

/** To'lanmagan, lekin rad etilmagan va egasi o'zi yashirmagan taklifnoma sinov havolasi bilan ochiladi. */
export function trialEligible(inv: Pick<IInvitation, 'status' | 'review'>): boolean {
  return inv.status === 'draft' && (inv.review === 'none' || inv.review === 'pending');
}

type Viewer = 'owner' | 'admin' | 'guest';

interface Visible {
  inv: IInvitation;
  viewer: Viewer;
}

/**
 * Slug bo'yicha mehmonlarga ochiq taklifnomani topadi:
 *  - nashr qilingan — hammaga;
 *  - admin tasdiqlagan, lekin egasi nashrdan olgan — faqat egasiga;
 *  - to'lanmagan (sinov) — egasiga va TRIAL_DEVICE_LIMIT ta qurilmaga.
 *    Sahifani ochish (`countTrial`) yangi qurilmani ro'yxatga qo'shadi; javob
 *    yoki tilak yuborish esa faqat ro'yxatdagi qurilmadan qabul qilinadi.
 *  - admin bergan imzolangan havola (?k=...) bilan va adminga — har doim.
 * Sinov to'lgan bo'lsa 403 { closed: true }: mehmon to'lov haqida emas,
 * "tayyorlanmoqda" degan sahifani ko'radi.
 */
async function findVisible(
  req: AuthedRequest,
  res: Response,
  { countTrial = false }: { countTrial?: boolean } = {}
): Promise<Visible | null> {
  const slug = String(req.params.slug ?? '').toLowerCase();
  const inv = await Invitation.findOne({ slug });
  if (!inv) {
    res.status(404).json({ error: 'Taklifnoma topilmadi' });
    return null;
  }
  const isOwner = Boolean(req.userId) && String(inv.owner) === req.userId;
  if (inv.status === 'published') return { inv, viewer: isOwner ? 'owner' : 'guest' };
  if (isOwner && (inv.review === 'approved' || trialEligible(inv))) return { inv, viewer: 'owner' };
  if (isPreviewKey(String(inv._id), req.query.k)) return { inv, viewer: 'admin' };

  // Admin tasdiqlashdan oldin qoralamani ko'ra olishi kerak (Telegram'dagi "Ko'rish")
  if (req.userId) {
    const user = await User.findById(req.userId).select('email');
    if (user && isAdminEmail(user.email)) return { inv, viewer: 'admin' };
  }

  if (trialEligible(inv)) {
    const visitor = visitorId(req);
    if (visitor && inv.trialDevices.includes(visitor)) return { inv, viewer: 'guest' };
    // Qidiruv va preview botlari har safar "yangi qurilma" — sinov o'rnini egallamasin
    const isBot = /bot|crawl|spider|slurp|facebookexternalhit|preview/i.test(req.get('User-Agent') ?? '');
    if (visitor && countTrial && !isBot && inv.trialDevices.length < TRIAL_DEVICE_LIMIT) {
      // Atomar: ro'yxat to'lmagan bo'lsagina qo'shiladi (bir vaqtda ochilsa ham chegaradan oshmaydi)
      const added = await Invitation.updateOne(
        { _id: inv._id, [`trialDevices.${TRIAL_DEVICE_LIMIT - 1}`]: { $exists: false } },
        { $addToSet: { trialDevices: visitor } }
      );
      if (added.modifiedCount) {
        if (inv.trialDevices.length + 1 >= TRIAL_DEVICE_LIMIT) notifyTrialFull(String(inv._id));
        return { inv, viewer: 'guest' };
      }
    }
    res.status(403).json({ error: 'Taklifnoma hozircha yopiq', closed: true });
    return null;
  }

  res.status(404).json({ error: 'Taklifnoma topilmadi' });
  return null;
}

export async function getPublicInvitation(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    // Nashr qilingan — keshdan (mehmonlarning aksariyati shu yo'ldan keladi)
    const snapshot = await getPublishedSnapshot(String(req.params.slug ?? ''));
    if (snapshot) {
      res.json(snapshot);
      return;
    }
    const found = await findVisible(req, res, { countTrial: true });
    if (!found) return;
    const { inv, viewer } = found;
    res.json({
      ...publicInvitation(inv),
      viewer,
      // Egasi va admin sahifa tepasida sinov holatini ko'radi; mehmonga bu aytilmaydi
      ...(viewer !== 'guest' && trialEligible(inv)
        ? { trial: { used: inv.trialDevices.length, limit: TRIAL_DEVICE_LIMIT } }
        : {}),
    });
  } catch (err) {
    next(err);
  }
}

export async function countOpen(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const slug = String(req.params.slug ?? '').toLowerCase();
    // $inc atomar — bir vaqtda bosilsa ham hisob yo'qolmaydi
    const updated = await Invitation.updateOne({ slug, status: 'published' }, { $inc: { openCount: 1 } });
    res.json({ ok: updated.modifiedCount > 0 });
  } catch (err) {
    next(err);
  }
}

/** POST /api/public/:slug/ref-visit — imzo orqali yaratish sahifasiga kelish (brauzer bir marta yuboradi). */
export async function countRefVisit(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const slug = String(req.params.slug ?? '').toLowerCase();
    const updated = await Invitation.updateOne({ slug, status: 'published' }, { $inc: { refVisits: 1 } });
    res.json({ ok: updated.modifiedCount > 0 });
  } catch (err) {
    next(err);
  }
}

export async function getWishes(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const snapshot = await getPublishedSnapshot(String(req.params.slug ?? ''));
    if (snapshot) {
      // Nashr qilingan — xotira keshidan (yangi tilak/yashirish keshni tozalaydi)
      res.json(await getPublicWishes(snapshot.id));
      return;
    }
    const found = await findVisible(req, res);
    if (!found) return;
    const wishes = await Wish.find({ invitation: found.inv._id, hidden: { $ne: true } })
      .select('name message createdAt')
      .sort({ createdAt: -1 })
      .lean();
    res.json(wishes);
  } catch (err) {
    next(err);
  }
}

interface Target {
  id: string;
  features: { wishes: boolean; rsvp: boolean };
  /** Egasi o'z taklifnomasini sinab ko'ryapti — unga xabar yuborilmaydi */
  byOwner: boolean;
}

/**
 * Tilak/javob qabul qiladigan taklifnoma: nashr qilingani keshdan (bazaga faqat
 * yozish uchun boriladi), qoralama esa findVisible orqali.
 */
async function findTarget(req: AuthedRequest, res: Response): Promise<Target | null> {
  const snapshot = await getPublishedSnapshot(String(req.params.slug ?? ''));
  if (snapshot) return { id: snapshot.id, features: snapshot.features, byOwner: false };
  const found = await findVisible(req, res);
  return found ? { id: String(found.inv._id), features: found.inv.features, byOwner: found.viewer !== 'guest' } : null;
}

export async function createWish(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const target = await findTarget(req, res);
    if (!target) return;
    if (!target.features.wishes) {
      res.status(403).json({ error: "Bu taklifnomada tilaklar o'chirilgan" });
      return;
    }
    const { name, message } = req.body as { name: string; message: string };
    const wish = await Wish.create({ invitation: target.id, name, message });
    const payload = { _id: wish._id, name: wish.name, message: wish.message, createdAt: wish.createdAt };
    emitWishCreated(target.id, payload);
    if (!target.byOwner) notifyWish(target.id, { name: wish.name, message: wish.message });
    res.status(201).json(payload);
  } catch (err) {
    next(err);
  }
}

export async function createRsvp(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const target = await findTarget(req, res);
    if (!target) return;
    if (!target.features.rsvp) {
      res.status(403).json({ error: "Bu taklifnomada javob berish o'chirilgan" });
      return;
    }
    const { name, attending, guests, guestCode } = req.body as {
      name: string;
      attending: boolean;
      guests?: number;
      guestCode?: string;
    };
    const count = attending ? guests ?? 1 : 1;
    // Ismli havola orqali kelgan bo'lsa — javob o'sha mehmonga yoziladi
    const guest =
      typeof guestCode === 'string' && GUEST_CODE_RE.test(guestCode)
        ? await Guest.findOneAndUpdate(
            { invitation: target.id, code: guestCode },
            { $set: { rsvp: { attending, guests: count, at: new Date() } } },
            { new: true }
          ).select('_id')
        : null;
    const rsvp = await Rsvp.create({
      invitation: target.id,
      name,
      attending,
      guests: count,
      ...(guest ? { guest: guest._id } : {}),
    });
    if (!target.byOwner) notifyRsvp(target.id, { name: rsvp.name, attending: rsvp.attending, guests: rsvp.guests }, Boolean(guest));
    res.status(201).json({ _id: rsvp._id, name: rsvp.name, attending: rsvp.attending, guests: rsvp.guests });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/public/:slug/guests/:code — ismli havola: mehmon ismini qaytaradi va
 * ochilganini yozadi (egasi yoki admin o'zi ochsa sanalmaydi).
 */
export async function openGuestLink(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const code = String(req.params.code ?? '');
    if (!GUEST_CODE_RE.test(code)) {
      res.status(404).json({ error: 'Havola topilmadi' });
      return;
    }
    const snapshot = await getPublishedSnapshot(String(req.params.slug ?? ''));
    let invitationId: string;
    let countIt: boolean;
    if (snapshot) {
      invitationId = snapshot.id;
      // Kirgan foydalanuvchi egasi bo'lishi mumkin — faqat shunda bazaga qaraymiz
      countIt = !req.userId || !(await Invitation.exists({ _id: snapshot.id, owner: req.userId }));
    } else {
      const found = await findVisible(req, res);
      if (!found) return;
      invitationId = String(found.inv._id);
      countIt = found.viewer === 'guest';
    }
    const filter = { invitation: new Types.ObjectId(invitationId), code };
    const now = new Date();
    const guest = countIt
      ? await Guest.findOneAndUpdate(
          filter,
          { $inc: { openCount: 1 }, $set: { lastOpenedAt: now }, $min: { firstOpenedAt: now } },
          { new: true }
        ).select('name')
      : await Guest.findOne(filter).select('name');
    if (!guest) {
      res.status(404).json({ error: 'Havola topilmadi' });
      return;
    }
    res.json({ name: guest.name, code });
  } catch (err) {
    next(err);
  }
}
