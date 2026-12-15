import { Invitation, publicInvitation } from '../models/Invitation';
import { Wish } from '../models/Wish';
import { cached, invitationKey, peekCached, wishesKey } from './publicCache';

export type PublicSnapshot = ReturnType<typeof publicInvitation>;

/**
 * Nashr qilingan taklifnoma (mehmonlar ko'radigan ko'rinishda) — xotira keshidan,
 * bo'lmasa bazadan. Qoralama yoki tasdiqlanmagan bo'lsa null: ularni faqat
 * egasi/admin ko'radi va bu yo'l keshlanmaydi (publicController.findVisible).
 */
export async function getPublishedSnapshot(slug: string): Promise<PublicSnapshot | null> {
  const key = slug.toLowerCase();
  return cached(invitationKey(key), async () => {
    const inv = await Invitation.findOne({ slug: key, status: 'published' });
    return inv ? publicInvitation(inv) : null;
  });
}

export interface PublicWish {
  _id: string;
  name: string;
  message: string;
  createdAt: string;
}

async function loadWishes(invitationId: string): Promise<PublicWish[]> {
  const list = await Wish.find({ invitation: invitationId, hidden: { $ne: true } })
    .select('name message createdAt')
    .sort({ createdAt: -1 })
    .lean();
  return list.map((w) => ({ _id: String(w._id), name: w.name, message: w.message, createdAt: w.createdAt.toISOString() }));
}

/** Taklifnomaning mehmonlarga ko'rinadigan tilaklari (yangisi birinchi). */
export function getPublicWishes(invitationId: string): Promise<PublicWish[]> {
  return cached(wishesKey(invitationId), () => loadWishes(invitationId));
}

/**
 * HTML'ga joylash uchun: keshda bo'lsa darhol, bo'lmasa undefined — sahifa bazani
 * kutmaydi, kesh esa keyingi mehmon uchun orqada to'ldiriladi.
 */
export function peekPublicWishes(invitationId: string): PublicWish[] | undefined {
  const list = peekCached<PublicWish[]>(wishesKey(invitationId));
  if (list === undefined) getPublicWishes(invitationId).catch(() => {});
  return list;
}
