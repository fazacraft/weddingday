import crypto from 'crypto';
import { Response, NextFunction } from 'express';
import { isValidObjectId, Types } from 'mongoose';
import {
  HIDDEN_TEMPLATE_KEYS,
  Invitation,
  IInvitation,
  RESERVED_SLUGS,
  SLUG_PATTERN,
  publicInvitation,
} from '../models/Invitation';
import { rememberUploadedMusic } from '../services/musicLibrary';
import { Wish } from '../models/Wish';
import { emitWishRemoved } from '../socket';
import { Rsvp } from '../models/Rsvp';
import { AuthedRequest } from '../middleware/auth';
import { removeInvitation } from '../services/invitations';
import { applyPublishRequest, notifyApprovalNeeded } from '../services/review';
import { deleteReceiptFile, sniffReceipt, storeReceipt } from '../services/receipts';
import { ADMIN_CHAT_ID, formattedCard, PAYMENT_BANK, PAYMENT_HOLDER, sendDocument, telegramEnabled } from '../services/telegram';
import { User, isAdminEmail } from '../models/User';
import { Guest, GUESTS_MAX, newGuestCode } from '../models/Guest';
import { Partner, normalizePartnerCode, PARTNER_CODE_RE } from '../models/Partner';
import { amountDue, formatSum, PAYMENT_AMOUNT, TRIAL_DEVICE_LIMIT } from '../services/business';
import { tgLinkParam } from '../services/ownerNotify';
import { trialEligible } from './publicController';

/** Klientdan qabul qilinadigan maydonlar — owner, openCount kabilarni o'zgartirib bo'lmaydi. */
const EDITABLE_FIELDS = [
  'slug', 'template', 'status',
  'groomName', 'brideName', 'date', 'time', 'eventTitle', 'inviteText',
  'greetingHeading', 'greetingMessage',
  'venueName', 'venueAddress', 'venueLandmark', 'googleMapUrl', 'yandexMapUrl',
  'schedule', 'couplePhoto', 'coverPhoto', 'venuePhoto', 'gallery', 'musicUrl', 'musicTitle', 'hideFromShowcase',
  'cardNumber', 'cardHolder', 'dressCode', 'features',
] as const;

function pickEditable(body: Record<string, unknown>): Partial<IInvitation> {
  const out: Record<string, unknown> = {};
  for (const key of EDITABLE_FIELDS) {
    if (body[key] !== undefined) out[key] = body[key];
  }
  if (typeof out.slug === 'string') out.slug = out.slug.trim().toLowerCase();
  if (Array.isArray(out.schedule)) {
    out.schedule = (out.schedule as { time?: unknown; title?: unknown }[])
      .filter((item) => item && String(item.title ?? '').trim() && item.time)
      .map((item) => ({ time: String(item.time ?? ''), title: String(item.title).trim() }))
      .sort((a, b) => a.time.localeCompare(b.time));
  }
  if (Array.isArray(out.gallery)) {
    out.gallery = (out.gallery as unknown[]).filter((url): url is string => typeof url === 'string' && url.trim() !== '');
  }
  return out as Partial<IInvitation>;
}

export function slugProblem(slug: string): string | null {
  if (!SLUG_PATTERN.test(slug)) return "3–60 belgi: a–z, 0–9 va chiziqcha (-)";
  if (RESERVED_SLUGS.has(slug)) return 'Bu manzil tizim uchun band qilingan';
  return null;
}

async function slugTaken(slug: string, exceptId?: string): Promise<boolean> {
  const filter: Record<string, unknown> = { slug };
  if (exceptId) filter._id = { $ne: exceptId };
  return Boolean(await Invitation.exists(filter));
}

/** Egasiga tegishli taklifnomani topadi, aks holda 404 qaytaradi. */
async function findOwned(req: AuthedRequest, res: Response): Promise<IInvitation | null> {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    res.status(404).json({ error: 'Taklifnoma topilmadi' });
    return null;
  }
  const inv = await Invitation.findOne({ _id: id, owner: req.userId });
  if (!inv) res.status(404).json({ error: 'Taklifnoma topilmadi' });
  return inv;
}

/**
 * Egasini tekshirish va asosiy so'rov bir vaqtda (baza uzoqda — ketma-ket ikki
 * so'rov ikki baravar kutish). Egasi bo'lmasa natija tashlanadi va 404.
 */
async function withOwned<T>(
  req: AuthedRequest,
  res: Response,
  query: (id: Types.ObjectId) => Promise<T>
): Promise<{ inv: IInvitation; result: T } | null> {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    res.status(404).json({ error: 'Taklifnoma topilmadi' });
    return null;
  }
  const [inv, result] = await Promise.all([
    Invitation.findOne({ _id: id, owner: req.userId }),
    query(new Types.ObjectId(String(id))),
  ]);
  if (!inv) {
    res.status(404).json({ error: 'Taklifnoma topilmadi' });
    return null;
  }
  return { inv, result };
}

async function requesterIsAdmin(req: AuthedRequest): Promise<boolean> {
  const user = await User.findById(req.userId).select('email');
  return Boolean(user && isAdminEmail(user.email));
}

function ownerView(inv: IInvitation, stats?: Record<string, number>) {
  const bot = process.env.TG_BOT_USERNAME;
  return {
    ...publicInvitation(inv),
    cardNumber: inv.cardNumber,
    cardHolder: inv.cardHolder,
    musicTitle: inv.musicTitle,
    hideFromShowcase: inv.hideFromShowcase,
    review: inv.review,
    reviewRequestedAt: inv.reviewRequestedAt,
    receipt: inv.receipt ? { contentType: inv.receipt.contentType, uploadedAt: inv.receipt.uploadedAt } : undefined,
    // To'lov ma'lumoti faqat kutilayotganda: kabinetdagi blok shundan chiziladi
    payment:
      inv.review === 'pending' && inv.status !== 'published'
        ? {
            card: formattedCard(),
            holder: PAYMENT_HOLDER || undefined,
            bank: PAYMENT_BANK || undefined,
            price: formatSum(amountDue(inv)),
            ...(inv.partnerDiscount ? { basePrice: formatSum(PAYMENT_AMOUNT), discount: formatSum(inv.partnerDiscount) } : {}),
          }
        : undefined,
    // Promo-kod faqat to'lovgacha o'zgartiriladi
    partner: inv.partnerCode ? { code: inv.partnerCode, discount: inv.partnerDiscount ?? 0 } : undefined,
    promoEditable: inv.review !== 'approved' && inv.status !== 'published',
    // Tasdiq kechiksa foydalanuvchi shu botga yozadi (t.me/<bot>?start=<id>)
    supportBot: bot || undefined,
    // Mehmon javoblari va tilaklari Telegram'ga: imzolangan havola bilan ulanadi
    telegram: bot
      ? { link: `https://t.me/${bot}?start=${tgLinkParam(String(inv._id))}`, connected: Boolean(inv.notifyTgChatId) }
      : undefined,
    // To'lovgacha havola cheklangan qurilmada ochiladi
    trial: trialEligible(inv) ? { used: inv.trialDevices.length, limit: TRIAL_DEVICE_LIMIT } : undefined,
    openCount: inv.openCount,
    createdAt: inv.createdAt,
    updatedAt: inv.updatedAt,
    ...(stats ? { stats } : {}),
  };
}

async function statsFor(ids: unknown[]) {
  const [wishes, rsvps] = await Promise.all([
    Wish.aggregate([{ $match: { invitation: { $in: ids } } }, { $group: { _id: '$invitation', n: { $sum: 1 } } }]),
    Rsvp.aggregate([
      { $match: { invitation: { $in: ids } } },
      {
        $group: {
          _id: '$invitation',
          coming: { $sum: { $cond: ['$attending', '$guests', 0] } },
          declined: { $sum: { $cond: ['$attending', 0, 1] } },
          replies: { $sum: 1 },
        },
      },
    ]),
  ]);
  const byId = new Map<string, Record<string, number>>();
  for (const id of ids) byId.set(String(id), { wishes: 0, replies: 0, coming: 0, declined: 0 });
  for (const w of wishes) byId.get(String(w._id))!.wishes = w.n;
  for (const r of rsvps) Object.assign(byId.get(String(r._id))!, { replies: r.replies, coming: r.coming, declined: r.declined });
  return byId;
}

export async function checkSlug(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const slug = String(req.params.slug ?? '').toLowerCase();
    const problem = slugProblem(slug);
    if (problem) {
      res.json({ slug, available: false, reason: problem });
      return;
    }
    const exceptId = typeof req.query.except === 'string' && isValidObjectId(req.query.except)
      ? req.query.except
      : undefined;
    const taken = await slugTaken(slug, exceptId);
    res.json({ slug, available: !taken, reason: taken ? 'Bu manzil band' : null });
  } catch (err) {
    next(err);
  }
}

export async function listMine(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const list = await Invitation.find({ owner: req.userId }).sort({ updatedAt: -1 });
    const stats = await statsFor(list.map((inv) => inv._id));
    res.json(list.map((inv) => ownerView(inv, stats.get(String(inv._id)))));
  } catch (err) {
    next(err);
  }
}

export async function getMine(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const found = await withOwned(req, res, (id) => statsFor([id]));
    if (!found) return;
    res.json(ownerView(found.inv, found.result.get(String(found.inv._id))));
  } catch (err) {
    next(err);
  }
}

export async function createInvitation(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = pickEditable(req.body as Record<string, unknown>);
    const slug = String(data.slug ?? '');
    const problem = slugProblem(slug);
    if (problem) {
      res.status(422).json({ error: problem, field: 'slug' });
      return;
    }
    const { status, ...rest } = data;
    // Boshqa taklifnoma ostidagi imzo orqali kelgan bo'lsa (o'ziniki emas)
    const ref = (req.body as { ref?: unknown }).ref;
    // Bir-biriga bog'liq bo'lmagan tekshiruvlar bir vaqtda (baza uzoqda)
    const [taken, source, isAdmin] = await Promise.all([
      slugTaken(slug),
      typeof ref === 'string' && SLUG_PATTERN.test(ref) ? Invitation.findOne({ slug: ref }).select('owner') : null,
      status === 'published' ? requesterIsAdmin(req) : false,
    ]);
    if (taken) {
      res.status(409).json({ error: 'Bu manzil band. Boshqasini tanlang.', field: 'slug' });
      return;
    }
    const inv = new Invitation({ ...rest, owner: req.userId, status: 'draft' });
    if (source && String(source.owner) !== req.userId) inv.referredBy = source._id as Types.ObjectId;
    // Hamkor havolasi (?hamkor=KOD) orqali kelgan bo'lsa — chegirma darhol yoziladi
    await applyPartner(inv, (req.body as { partner?: unknown }).partner).catch(() => false);
    const notify = status === 'published' && applyPublishRequest(inv, isAdmin);
    await inv.save();
    // O'z musiqasi bo'lsa — kutubxonaga nomzod (admin tasdiqlasa hammaga ko'rinadi)
    rememberUploadedMusic(inv).catch((err) => console.warn('Music library:', (err as Error).message));
    if (notify) void notifyApprovalNeeded(inv);
    res.status(201).json(ownerView(inv));
  } catch (err) {
    next(err);
  }
}

export async function updateInvitation(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = pickEditable(req.body as Record<string, unknown>);
    const { status, ...rest } = data;
    // Egasi, statistika, manzil bandligi va admin tekshiruvi — hammasi bir vaqtda
    const found = await withOwned(req, res, (id) =>
      Promise.all([
        statsFor([id]),
        data.slug !== undefined && !slugProblem(data.slug) ? slugTaken(data.slug, String(id)) : false,
        status === 'published' ? requesterIsAdmin(req) : false,
      ])
    );
    if (!found) return;
    const { inv } = found;
    const [stats, taken, isAdmin] = found.result;
    if (data.template && data.template !== inv.template && HIDDEN_TEMPLATE_KEYS.includes(data.template)) {
      res.status(422).json({ error: "Bu shablon yangi taklifnomalar uchun yopilgan", field: 'template' });
      return;
    }
    if (data.slug !== undefined && data.slug !== inv.slug) {
      const problem = slugProblem(data.slug);
      if (problem) {
        res.status(422).json({ error: problem, field: 'slug' });
        return;
      }
      if (taken) {
        res.status(409).json({ error: 'Bu manzil band. Boshqasini tanlang.', field: 'slug' });
        return;
      }
    }
    inv.set(rest);
    if (status === 'draft') inv.status = 'draft';
    const notify = status === 'published' && applyPublishRequest(inv, isAdmin);
    await inv.save();
    // O'z musiqasi bo'lsa — kutubxonaga nomzod (admin tasdiqlasa hammaga ko'rinadi)
    rememberUploadedMusic(inv).catch((err) => console.warn('Music library:', (err as Error).message));
    if (notify) void notifyApprovalNeeded(inv);
    res.json(ownerView(inv, stats.get(String(inv._id))));
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/invitations/:id/receipt — egasi to'lov chekini saytdan yuklaydi.
 * Chek admin'ga Telegram orqali tasdiqlash tugmalari bilan ham boradi; u yerga
 * yetmasa ham saqlangan bo'ladi va admin panelda ko'rinadi.
 */
export async function uploadReceipt(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const found = await withOwned(req, res, (id) => statsFor([id]));
    if (!found) return;
    const { inv, result: stats } = found;
    if (inv.review !== 'pending' || inv.status === 'published') {
      res.status(409).json({ error: "Bu taklifnoma uchun to'lov kutilmayapti" });
      return;
    }
    const type = req.file ? sniffReceipt(req.file.buffer) : null;
    if (!req.file || !type) {
      res.status(422).json({ error: 'Chek JPG, PNG, WEBP rasm yoki PDF bo\'lishi kerak (5 MB gacha)' });
      return;
    }
    const filename = `${inv.slug}-${crypto.randomUUID()}.${type.ext}`;
    await storeReceipt(filename, req.file.buffer, type.contentType);
    const previous = inv.receipt?.filename;
    inv.receipt = { filename, contentType: type.contentType, size: req.file.size, uploadedAt: new Date() };
    await inv.save();
    // Eski chekni o'chirishni kutmaymiz
    deleteReceiptFile(previous).catch((err) => console.warn('Receipt cleanup:', (err as Error).message));

    if (telegramEnabled()) {
      const data = req.file.buffer;
      void sendDocument(ADMIN_CHAT_ID, data, filename, type.contentType, `🧾 ${inv.groomName} & ${inv.brideName} — to'lov cheki`)
        .then(() => notifyApprovalNeeded(inv, 'receipt'))
        .catch((err) => console.error('Receipt notification failed:', (err as Error).message));
    }
    res.json(ownerView(inv, stats.get(String(inv._id))));
  } catch (err) {
    next(err);
  }
}

export async function deleteInvitation(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const inv = await findOwned(req, res);
    if (!inv) return;
    await removeInvitation(inv);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
}

export async function listInvitationWishes(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const found = await withOwned(req, res, (id) => Wish.find({ invitation: id }).sort({ createdAt: -1 }).lean());
    if (!found) return;
    res.json(found.result);
  } catch (err) {
    next(err);
  }
}

export async function deleteInvitationWish(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const inv = await findOwned(req, res);
    if (!inv) return;
    if (!isValidObjectId(req.params.wishId)) {
      res.status(404).json({ error: 'Tilak topilmadi' });
      return;
    }
    const { deletedCount } = await Wish.deleteOne({ _id: req.params.wishId, invitation: inv._id });
    if (deletedCount) emitWishRemoved(String(inv._id), String(req.params.wishId));
    res.status(204).end();
  } catch (err) {
    next(err);
  }
}

export async function listInvitationRsvps(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const found = await withOwned(req, res, (id) => Rsvp.find({ invitation: id }).sort({ createdAt: -1 }).lean());
    if (!found) return;
    res.json(found.result);
  } catch (err) {
    next(err);
  }
}

/* ------------------------------- Hamkor (promo-kod) ------------------------------- */

/** Faol hamkor kodini taklifnomaga yozadi; bo'sh kod — olib tashlaydi. Topilmasa false. */
async function applyPartner(inv: IInvitation, raw: unknown): Promise<boolean> {
  const code = normalizePartnerCode(raw);
  if (!code) {
    inv.partnerCode = undefined;
    inv.partnerDiscount = undefined;
    inv.partnerCommission = undefined;
    return true;
  }
  if (!PARTNER_CODE_RE.test(code)) return false;
  const partner = await Partner.findOne({ code, active: true });
  if (!partner) return false;
  inv.partnerCode = partner.code;
  inv.partnerDiscount = Math.min(partner.discount, PAYMENT_AMOUNT);
  inv.partnerCommission = partner.commission;
  return true;
}

/** POST /api/invitations/:id/promo { code } — to'lovdan oldin promo-kod qo'llash yoki olib tashlash. */
export async function setPromoCode(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const found = await withOwned(req, res, (id) => statsFor([id]));
    if (!found) return;
    const { inv, result: stats } = found;
    if (inv.review === 'approved' || inv.status === 'published') {
      res.status(409).json({ error: "To'lov tasdiqlangan — promo-kodni o'zgartirib bo'lmaydi" });
      return;
    }
    if (!(await applyPartner(inv, (req.body as { code?: unknown }).code))) {
      res.status(422).json({ error: 'Bunday promo-kod topilmadi' });
      return;
    }
    await inv.save();
    res.json(ownerView(inv, stats.get(String(inv._id))));
  } catch (err) {
    next(err);
  }
}

/* ------------------------------- Telegram xabarlari ------------------------------- */

/** DELETE /api/invitations/:id/telegram — javob va tilaklar haqidagi xabarlarni o'chirish. */
export async function disconnectTelegram(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const found = await withOwned(req, res, (id) => statsFor([id]));
    if (!found) return;
    const { inv, result: stats } = found;
    inv.notifyTgChatId = undefined;
    await inv.save();
    res.json(ownerView(inv, stats.get(String(inv._id))));
  } catch (err) {
    next(err);
  }
}

/* ------------------------------- Ismli havolalar ------------------------------- */

const GUEST_FIELDS = 'name code openCount firstOpenedAt lastOpenedAt rsvp createdAt';

/** GET /api/invitations/:id/guests */
export async function listGuests(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const found = await withOwned(req, res, (id) => Guest.find({ invitation: id }).select(GUEST_FIELDS).sort({ createdAt: 1 }).lean());
    if (!found) return;
    res.json(found.result);
  } catch (err) {
    next(err);
  }
}

function isDuplicateKey(err: unknown): boolean {
  return typeof err === 'object' && err !== null && (err as { code?: number }).code === 11000;
}

/** POST /api/invitations/:id/guests { names: string[] } — bir nechta mehmon qo'shish. */
export async function addGuests(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const raw = (req.body as { names?: unknown }).names;
    const names = (Array.isArray(raw) ? raw : [])
      .map((n) => (typeof n === 'string' ? n.replace(/\s+/g, ' ').trim().slice(0, 80) : ''))
      .filter(Boolean);
    if (names.length === 0) {
      res.status(422).json({ error: 'Kamida bitta ism kiriting' });
      return;
    }
    // Kod faqat shu taklifnoma ichida noyob bo'lishi kerak — mavjudlarini bilsak, bitta so'rov bilan yozamiz
    const found = await withOwned(req, res, (id) => Guest.find({ invitation: id }).select('code').lean());
    if (!found) return;
    const { inv, result: existing } = found;
    if (existing.length + names.length > GUESTS_MAX) {
      res.status(422).json({ error: `Bitta taklifnomada ko'pi bilan ${GUESTS_MAX} ta ismli havola. Hozir ${existing.length} ta bor.` });
      return;
    }
    const used = new Set(existing.map((g) => g.code));
    const docs = names.map((name) => {
      let code = newGuestCode();
      while (used.has(code)) code = newGuestCode();
      used.add(code);
      return { invitation: inv._id, name, code };
    });
    try {
      const created = await Guest.insertMany(docs);
      res.status(201).json(created.map((g) => ({
        _id: g._id, name: g.name, code: g.code, openCount: g.openCount, createdAt: g.createdAt,
      })));
    } catch (err) {
      // Juda kam holat: shu payt boshqa oynadan ham qo'shilib, kod mos kelib qoldi
      if (!isDuplicateKey(err)) throw err;
      res.status(409).json({ error: "Ro'yxat shu payt o'zgardi. Sahifani yangilab, qayta qo'shing." });
    }
  } catch (err) {
    next(err);
  }
}

/** PATCH /api/invitations/:id/guests/:guestId { name } */
export async function renameGuest(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const name = String((req.body as { name?: unknown }).name ?? '').replace(/\s+/g, ' ').trim().slice(0, 80);
    if (!name || !isValidObjectId(req.params.guestId)) {
      res.status(422).json({ error: 'Ismni kiriting' });
      return;
    }
    // O'zgartirish — avval egasini tekshiramiz (withOwned so'rovni parallel bajaradi)
    const inv = await findOwned(req, res);
    if (!inv) return;
    const guest = await Guest.findOneAndUpdate({ _id: req.params.guestId, invitation: inv._id }, { $set: { name } }, { new: true })
      .select(GUEST_FIELDS)
      .lean();
    if (!guest) {
      res.status(404).json({ error: 'Mehmon topilmadi' });
      return;
    }
    res.json(guest);
  } catch (err) {
    next(err);
  }
}

/** DELETE /api/invitations/:id/guests/:guestId — havola ishlamay qoladi, javobi esa ro'yxatda qoladi. */
export async function deleteGuest(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!isValidObjectId(req.params.guestId)) {
      res.status(404).json({ error: 'Mehmon topilmadi' });
      return;
    }
    const inv = await findOwned(req, res);
    if (!inv) return;
    await Guest.deleteOne({ _id: req.params.guestId, invitation: inv._id });
    res.status(204).end();
  } catch (err) {
    next(err);
  }
}
