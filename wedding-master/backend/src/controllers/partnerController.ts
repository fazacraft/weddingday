import { Response, NextFunction } from 'express';
import { isValidObjectId } from 'mongoose';
import { AuthedRequest } from '../middleware/auth';
import { Invitation } from '../models/Invitation';
import { Partner, IPartner, normalizePartnerCode, PARTNER_CODE_RE } from '../models/Partner';
import { PARTNER_DEFAULT_COMMISSION, PARTNER_DEFAULT_DISCOUNT, PAYMENT_AMOUNT } from '../services/business';

/*
 * Hamkorlik dasturi (admin panel → Hamkorlar). Hamkor kodi bilan kelgan
 * taklifnoma to'lovi tasdiqlansa (approvedAt), hamkorga o'sha paytdagi
 * shart bo'yicha ulush yoziladi. To'lab berilganlar `payouts` da.
 */

interface PartnerStats {
  _id: string;
  invitations: number;
  paid: number;
  earned: number;
}

async function statsByCode(codes: string[]): Promise<Map<string, PartnerStats>> {
  const rows = await Invitation.aggregate<PartnerStats>([
    { $match: { partnerCode: { $in: codes } } },
    {
      $group: {
        _id: '$partnerCode',
        invitations: { $sum: 1 },
        paid: { $sum: { $cond: [{ $ifNull: ['$approvedAt', false] }, 1, 0] } },
        earned: { $sum: { $cond: [{ $ifNull: ['$approvedAt', false] }, { $ifNull: ['$partnerCommission', 0] }, 0] } },
      },
    },
  ]);
  return new Map(rows.map((r) => [r._id, r]));
}

function partnerView(p: IPartner, stats?: PartnerStats) {
  const paidOut = p.payouts.reduce((sum, x) => sum + x.amount, 0);
  const earned = stats?.earned ?? 0;
  return {
    id: String(p._id),
    code: p.code,
    name: p.name,
    contact: p.contact,
    discount: p.discount,
    commission: p.commission,
    active: p.active,
    note: p.note,
    createdAt: p.createdAt,
    invitations: stats?.invitations ?? 0,
    paid: stats?.paid ?? 0,
    earned,
    paidOut,
    balance: earned - paidOut,
    payouts: [...p.payouts].reverse(),
  };
}

/** Summani tekshiradi: butun, manfiy emas, narxdan katta emas. */
function sumField(raw: unknown, fallback: number): number | null {
  if (raw === undefined || raw === null || raw === '') return fallback;
  const n = Number(raw);
  return Number.isInteger(n) && n >= 0 && n <= PAYMENT_AMOUNT ? n : null;
}

/** GET /api/admin/partners */
export async function listPartners(_req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const partners = await Partner.find().sort({ createdAt: -1 });
    const stats = await statsByCode(partners.map((p) => p.code));
    res.json({
      defaults: { discount: PARTNER_DEFAULT_DISCOUNT, commission: PARTNER_DEFAULT_COMMISSION },
      items: partners.map((p) => partnerView(p, stats.get(p.code))),
    });
  } catch (err) {
    next(err);
  }
}

/** POST /api/admin/partners { code, name, contact?, discount?, commission?, note? } */
export async function createPartner(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const body = req.body as Record<string, unknown>;
    const code = normalizePartnerCode(body.code);
    const name = String(body.name ?? '').trim();
    if (!PARTNER_CODE_RE.test(code)) {
      res.status(422).json({ error: 'Kod: 3–20 ta lotin harfi yoki raqam (masalan FOTO1)' });
      return;
    }
    if (!name) {
      res.status(422).json({ error: 'Hamkor nomini kiriting' });
      return;
    }
    const discount = sumField(body.discount, PARTNER_DEFAULT_DISCOUNT);
    const commission = sumField(body.commission, PARTNER_DEFAULT_COMMISSION);
    if (discount === null || commission === null) {
      res.status(422).json({ error: "Chegirma va ulush 0 dan narxgacha bo'lgan butun son (so'mda)" });
      return;
    }
    if (await Partner.exists({ code })) {
      res.status(409).json({ error: 'Bu kod band' });
      return;
    }
    const partner = await Partner.create({
      code,
      name,
      contact: String(body.contact ?? '').trim(),
      note: String(body.note ?? '').trim(),
      discount,
      commission,
    });
    res.status(201).json(partnerView(partner));
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/admin/partners/:id — nom, aloqa, shartlar, faol/nofaol.
 * Kod o'zgarmaydi: u allaqachon taklifnomalarga yozilgan.
 */
export async function updatePartner(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const partner = isValidObjectId(req.params.id) ? await Partner.findById(req.params.id) : null;
    if (!partner) {
      res.status(404).json({ error: 'Hamkor topilmadi' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    if (body.name !== undefined) {
      const name = String(body.name).trim();
      if (!name) {
        res.status(422).json({ error: 'Hamkor nomini kiriting' });
        return;
      }
      partner.name = name;
    }
    if (body.contact !== undefined) partner.contact = String(body.contact).trim();
    if (body.note !== undefined) partner.note = String(body.note).trim();
    if (body.active !== undefined) partner.active = Boolean(body.active);
    for (const key of ['discount', 'commission'] as const) {
      if (body[key] === undefined) continue;
      const value = sumField(body[key], partner[key]);
      if (value === null) {
        res.status(422).json({ error: "Chegirma va ulush 0 dan narxgacha bo'lgan butun son (so'mda)" });
        return;
      }
      partner[key] = value;
    }
    await partner.save();
    const stats = await statsByCode([partner.code]);
    res.json(partnerView(partner, stats.get(partner.code)));
  } catch (err) {
    next(err);
  }
}

/** POST /api/admin/partners/:id/payouts { amount, note? } — hamkorga to'lab berilgan summa. */
export async function addPayout(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const partner = isValidObjectId(req.params.id) ? await Partner.findById(req.params.id) : null;
    if (!partner) {
      res.status(404).json({ error: 'Hamkor topilmadi' });
      return;
    }
    const amount = Number((req.body as { amount?: unknown }).amount);
    if (!Number.isInteger(amount) || amount < 1 || amount > 100_000_000) {
      res.status(422).json({ error: "Summani so'mda kiriting" });
      return;
    }
    partner.payouts.push({ amount, at: new Date(), note: String((req.body as { note?: unknown }).note ?? '').trim().slice(0, 200) });
    await partner.save();
    const stats = await statsByCode([partner.code]);
    res.status(201).json(partnerView(partner, stats.get(partner.code)));
  } catch (err) {
    next(err);
  }
}

/** GET /api/admin/partners/:id/invitations — shu kod bilan kelgan taklifnomalar. */
export async function partnerInvitations(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const partner = isValidObjectId(req.params.id) ? await Partner.findById(req.params.id).select('code') : null;
    if (!partner) {
      res.status(404).json({ error: 'Hamkor topilmadi' });
      return;
    }
    const list = await Invitation.find({ partnerCode: partner.code })
      .select('slug groomName brideName status review approvedAt partnerCommission partnerDiscount createdAt')
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();
    res.json(
      list.map((inv) => ({
        id: String(inv._id),
        slug: inv.slug,
        groomName: inv.groomName,
        brideName: inv.brideName,
        status: inv.status,
        review: inv.review,
        approvedAt: inv.approvedAt,
        commission: inv.approvedAt ? inv.partnerCommission ?? 0 : 0,
        discount: inv.partnerDiscount ?? 0,
        createdAt: inv.createdAt,
      }))
    );
  } catch (err) {
    next(err);
  }
}
