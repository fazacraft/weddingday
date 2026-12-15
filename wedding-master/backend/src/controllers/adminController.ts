import { Response, NextFunction } from 'express';
import { isValidObjectId, Types } from 'mongoose';
import { Invitation } from '../models/Invitation';
import { User, isAdminEmail } from '../models/User';
import { Wish } from '../models/Wish';
import { Rsvp } from '../models/Rsvp';
import { AuthedRequest, signImpersonationToken } from '../middleware/auth';
import { previewKey } from '../services/previewKey';
import { removeInvitation } from '../services/invitations';
import { decideReview } from '../services/review';
import { receiptStream } from '../services/receipts';
import { syncUploadedMusic } from '../services/musicLibrary';
import { emitWishCreated, emitWishRemoved } from '../socket';

const PAGE_SIZE = 25;

function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function pageOf(req: AuthedRequest): number {
  return Math.max(1, Number.parseInt(String(req.query.page ?? '1'), 10) || 1);
}

/** Taklifnomalar bo'yicha tilak va javoblar soni. */
async function countsFor(ids: Types.ObjectId[]) {
  const [wishes, rsvps] = await Promise.all([
    Wish.aggregate([{ $match: { invitation: { $in: ids } } }, { $group: { _id: '$invitation', n: { $sum: 1 } } }]),
    Rsvp.aggregate([{ $match: { invitation: { $in: ids } } }, { $group: { _id: '$invitation', n: { $sum: 1 } } }]),
  ]);
  const w = new Map(wishes.map((x) => [String(x._id), x.n as number]));
  const r = new Map(rsvps.map((x) => [String(x._id), x.n as number]));
  return (id: Types.ObjectId) => ({ wishes: w.get(String(id)) ?? 0, replies: r.get(String(id)) ?? 0 });
}

export async function stats(_req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    await syncUploadedMusic();
    const [users, invitations, published, pending, wishes, rsvps, featured] = await Promise.all([
      User.countDocuments(),
      Invitation.countDocuments(),
      Invitation.countDocuments({ status: 'published' }),
      Invitation.countDocuments({ review: 'pending' }),
      Wish.countDocuments(),
      Rsvp.countDocuments(),
      Invitation.countDocuments({ featured: true, status: 'published' }),
    ]);
    res.json({ users, invitations, published, pending, wishes, rsvps, featured });
  } catch (err) {
    next(err);
  }
}

export async function listInvitations(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const q = String(req.query.q ?? '').trim();
    const filter: Record<string, unknown> = {};
    if (req.query.status === 'published' || req.query.status === 'draft') filter.status = req.query.status;
    if (req.query.status === 'pending') filter.review = 'pending';
    if (req.query.status === 'featured') filter.featured = true;
    // Saytdagi "Namunalar"da ko'rinayotganlar / ko'rinmayotganlar
    if (req.query.status === 'showcase') Object.assign(filter, { status: 'published', hideFromShowcase: { $ne: true }, showcaseHidden: { $ne: true } });
    if (req.query.status === 'showcase-hidden') filter.$and = [{ $or: [{ hideFromShowcase: true }, { showcaseHidden: true }] }];
    if (q) {
      const re = new RegExp(escapeRegex(q), 'i');
      const owners = await User.find({ $or: [{ email: re }, { name: re }] }).select('_id');
      filter.$or = [
        { slug: re },
        { groomName: re },
        { brideName: re },
        { venueName: re },
        { owner: { $in: owners.map((o) => o._id) } },
      ];
    }
    if (isValidObjectId(req.query.owner)) filter.owner = req.query.owner;

    const page = pageOf(req);
    const [total, list] = await Promise.all([
      Invitation.countDocuments(filter),
      Invitation.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * PAGE_SIZE)
        .limit(PAGE_SIZE)
        .populate<{ owner: { _id: Types.ObjectId; name: string; email: string } | null }>('owner', 'name email'),
    ]);
    const ids = list.map((i) => i._id as Types.ObjectId);
    const [counts, referred] = await Promise.all([
      countsFor(ids),
      Invitation.aggregate([{ $match: { referredBy: { $in: ids } } }, { $group: { _id: '$referredBy', n: { $sum: 1 } } }]),
    ]);
    const referredBy = new Map(referred.map((r) => [String(r._id), r.n as number]));
    res.json({
      total,
      page,
      pageSize: PAGE_SIZE,
      items: list.map((inv) => ({
        id: String(inv._id),
        slug: inv.slug,
        template: inv.template,
        status: inv.status,
        review: inv.review,
        groomName: inv.groomName,
        brideName: inv.brideName,
        date: inv.date,
        venueName: inv.venueName,
        openCount: inv.openCount,
        refVisits: inv.refVisits ?? 0,
        referred: referredBy.get(String(inv._id)) ?? 0,
        featured: inv.featured,
        hideFromShowcase: inv.hideFromShowcase,
        showcaseHidden: inv.showcaseHidden,
        showcasePhoto: inv.showcasePhoto ?? '',
        // Kartochka rasmi uchun tanlov: taklifnomaning o'z rasmlari (Namunalardagi tartibda)
        photos: [...new Set([inv.coverPhoto, inv.couplePhoto, ...(inv.gallery ?? []), inv.venuePhoto].filter(Boolean))],
        createdAt: inv.createdAt,
        previewKey: previewKey(String(inv._id)),
        hasReceipt: Boolean(inv.receipt),
        partnerCode: inv.partnerCode,
        owner: inv.owner ? { id: String(inv.owner._id), name: inv.owner.name, email: inv.owner.email } : null,
        ...counts(inv._id as Types.ObjectId),
      })),
    });
  } catch (err) {
    next(err);
  }
}

export async function setInvitationStatus(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const status = (req.body as { status?: string }).status;
    if (!isValidObjectId(req.params.id) || (status !== 'published' && status !== 'draft')) {
      res.status(422).json({ error: "Noto'g'ri so'rov" });
      return;
    }
    // Admin nashr qilsa, bu tasdiq hisoblanadi
    const update = status === 'published' ? { status, review: 'approved' } : { status };
    const inv = await Invitation.findByIdAndUpdate(req.params.id, update, { new: true });
    if (!inv) {
      res.status(404).json({ error: 'Taklifnoma topilmadi' });
      return;
    }
    // Hamkor ulushi tasdiqlangan sanaga qarab hisoblanadi (services/review bilan bir xil)
    if (status === 'published' && !inv.approvedAt) {
      await Invitation.updateOne({ _id: inv._id, approvedAt: { $exists: false } }, { $set: { approvedAt: new Date() } });
    }
    res.json({ id: String(inv._id), status: inv.status, review: inv.review });
  } catch (err) {
    next(err);
  }
}

export async function reviewInvitation(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const decision = (req.body as { decision?: string }).decision;
    if (decision !== 'approve' && decision !== 'reject') {
      res.status(422).json({ error: "Noto'g'ri so'rov" });
      return;
    }
    const inv = await decideReview(String(req.params.id), decision);
    if (!inv) {
      res.status(404).json({ error: 'Taklifnoma topilmadi' });
      return;
    }
    res.json({ id: String(inv._id), status: inv.status, review: inv.review });
  } catch (err) {
    next(err);
  }
}

/** GET /api/admin/invitations/:id/receipt — to'lov cheki (faqat admin). */
export async function getReceipt(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const inv = isValidObjectId(req.params.id) ? await Invitation.findById(req.params.id).select('receipt') : null;
    if (!inv?.receipt) {
      res.status(404).json({ error: 'Chek topilmadi' });
      return;
    }
    res.setHeader('Content-Type', inv.receipt.contentType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-store');
    receiptStream(inv.receipt.filename).on('error', next).pipe(res);
  } catch (err) {
    next(err);
  }
}

export async function deleteInvitation(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const inv = isValidObjectId(req.params.id) ? await Invitation.findById(req.params.id) : null;
    if (!inv) {
      res.status(404).json({ error: 'Taklifnoma topilmadi' });
      return;
    }
    await removeInvitation(inv);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
}

export async function listUsers(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const q = String(req.query.q ?? '').trim();
    const filter = q ? { $or: [{ email: new RegExp(escapeRegex(q), 'i') }, { name: new RegExp(escapeRegex(q), 'i') }] } : {};
    const page = pageOf(req);
    const [total, users] = await Promise.all([
      User.countDocuments(filter),
      User.find(filter).sort({ createdAt: -1 }).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE),
    ]);
    const counts = await Invitation.aggregate([
      { $match: { owner: { $in: users.map((u) => u._id) } } },
      { $group: { _id: '$owner', n: { $sum: 1 } } },
    ]);
    const byOwner = new Map(counts.map((c) => [String(c._id), c.n as number]));
    res.json({
      total,
      page,
      pageSize: PAGE_SIZE,
      items: users.map((u) => ({
        id: String(u._id),
        name: u.name,
        email: u.email,
        isAdmin: isAdminEmail(u.email),
        createdAt: u.createdAt,
        lastLoginAt: u.lastLoginAt ?? null,
        invitations: byOwner.get(String(u._id)) ?? 0,
      })),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/admin/users/:id/impersonate — admin foydalanuvchi hisobiga kiradi.
 * Parollar faqat xesh holida saqlanadi (ularni hech kim, admin ham bilmaydi) —
 * shuning uchun parol o'rniga 2 soatlik kirish tokeni beriladi.
 */
export async function impersonateUser(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = isValidObjectId(req.params.id) ? await User.findById(req.params.id).select('email') : null;
    if (!user) {
      res.status(404).json({ error: 'Foydalanuvchi topilmadi' });
      return;
    }
    console.info(`Admin impersonation: ${user.email} (ip ${req.ip})`);
    res.json({ token: signImpersonationToken(String(user._id)) });
  } catch (err) {
    next(err);
  }
}

/** GET /api/admin/wishes — barcha taklifnomalardagi tilaklar, yangilari birinchi. */
export async function listWishes(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const q = String(req.query.q ?? '').trim();
    const filter: Record<string, unknown> = {};
    if (req.query.status === 'hidden') filter.hidden = true;
    if (req.query.status === 'visible') filter.hidden = { $ne: true };
    if (isValidObjectId(req.query.invitation)) filter.invitation = req.query.invitation;
    if (q) {
      const re = new RegExp(escapeRegex(q), 'i');
      const invitations = await Invitation.find({ $or: [{ slug: re }, { groomName: re }, { brideName: re }] }).select('_id');
      filter.$or = [{ name: re }, { message: re }, { invitation: { $in: invitations.map((i) => i._id) } }];
    }
    const page = pageOf(req);
    const [total, list] = await Promise.all([
      Wish.countDocuments(filter),
      Wish.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * PAGE_SIZE)
        .limit(PAGE_SIZE)
        .populate<{
          invitation: { _id: Types.ObjectId; slug: string; groomName: string; brideName: string; status: string } | null;
        }>('invitation', 'slug groomName brideName status'),
    ]);
    res.json({
      total,
      page,
      pageSize: PAGE_SIZE,
      items: list.map((w) => ({
        id: String(w._id),
        name: w.name,
        message: w.message,
        hidden: Boolean(w.hidden),
        createdAt: w.createdAt,
        invitation: w.invitation
          ? {
              id: String(w.invitation._id),
              slug: w.invitation.slug,
              groomName: w.invitation.groomName,
              brideName: w.invitation.brideName,
              status: w.invitation.status,
            }
          : null,
      })),
    });
  } catch (err) {
    next(err);
  }
}

/** PATCH /api/admin/wishes/:id { hidden } — tilakni mehmonlardan yashirish yoki qaytarish. */
export async function setWishHidden(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const hidden = (req.body as { hidden?: unknown }).hidden;
    if (!isValidObjectId(req.params.id) || typeof hidden !== 'boolean') {
      res.status(422).json({ error: "Noto'g'ri so'rov" });
      return;
    }
    const wish = await Wish.findByIdAndUpdate(req.params.id, { hidden }, { new: true });
    if (!wish) {
      res.status(404).json({ error: 'Tilak topilmadi' });
      return;
    }
    // Ochiq sahifalar darhol yangilanadi: yashirilsa yo'qoladi, qaytarilsa o'z o'rnida chiqadi
    if (hidden) emitWishRemoved(String(wish.invitation), String(wish._id));
    else emitWishCreated(String(wish.invitation), { _id: wish._id, name: wish.name, message: wish.message, createdAt: wish.createdAt });
    res.json({ id: String(wish._id), hidden: wish.hidden });
  } catch (err) {
    next(err);
  }
}

/** DELETE /api/admin/wishes/:id — tilakni butunlay o'chiradi. */
export async function deleteWish(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const wish = isValidObjectId(req.params.id) ? await Wish.findByIdAndDelete(req.params.id) : null;
    if (!wish) {
      res.status(404).json({ error: 'Tilak topilmadi' });
      return;
    }
    emitWishRemoved(String(wish.invitation), String(wish._id));
    res.status(204).end();
  } catch (err) {
    next(err);
  }
}

/** Foydalanuvchini va uning barcha taklifnomalarini o'chiradi. Adminlarni o'chirib bo'lmaydi. */
export async function deleteUser(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = isValidObjectId(req.params.id) ? await User.findById(req.params.id) : null;
    if (!user) {
      res.status(404).json({ error: 'Foydalanuvchi topilmadi' });
      return;
    }
    if (isAdminEmail(user.email)) {
      res.status(403).json({ error: "Admin hisobini o'chirib bo'lmaydi" });
      return;
    }
    const invitations = await Invitation.find({ owner: user._id });
    for (const inv of invitations) await removeInvitation(inv);
    await user.deleteOne();
    res.status(204).end();
  } catch (err) {
    next(err);
  }
}
