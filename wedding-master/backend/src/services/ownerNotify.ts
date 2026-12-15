/**
 * Taklifnoma egasiga Telegram bot orqali xabarlar: yangi javob (RSVP), yangi
 * tilak, sinov havolasi to'lgani va to'y arafasidagi xulosa.
 *
 * Xabar faqat `notifyTgChatId` ga boradi. U kabinetdagi imzolangan havola
 * (t.me/<bot>?start=<id>_<imzo>) orqali yoziladi: taklifnoma id'si ochiq
 * (mehmon sahifasida bor), imzosiz bog'lash mumkin bo'lsa, begona odam
 * mehmonlar ro'yxatini o'z Telegramiga ola bilardi.
 */
import crypto from 'crypto';
import { Types } from 'mongoose';
import { JWT_SECRET } from '../middleware/auth';
import { Invitation, type IInvitation } from '../models/Invitation';
import { Rsvp } from '../models/Rsvp';
import { Wish } from '../models/Wish';
import { escapeHtml, publicLink, sendToChat } from './telegram';
import { TRIAL_DEVICE_LIMIT } from './business';

function linkSignature(invitationId: string): string {
  return crypto.createHmac('sha256', JWT_SECRET).update(`tglink:${invitationId}`).digest('base64url').slice(0, 12);
}

/** /start parametri: "<id>_<imzo>" (Telegram ruxsat bergan belgilar: A-Z a-z 0-9 _ -). */
export function tgLinkParam(invitationId: string): string {
  return `${invitationId}_${linkSignature(invitationId)}`;
}

/** Imzo to'g'ri bo'lsa taklifnoma id'si, aks holda null. */
export function verifyTgLinkParam(param: string): string | null {
  const match = /^([a-f0-9]{24})_([A-Za-z0-9_-]{12})$/.exec(param);
  if (!match) return null;
  const expected = Buffer.from(linkSignature(match[1]));
  const given = Buffer.from(match[2]);
  return given.length === expected.length && crypto.timingSafeEqual(given, expected) ? match[1] : null;
}

function coupleNames(inv: Pick<IInvitation, 'groomName' | 'brideName'>): string {
  return `${escapeHtml(inv.groomName)} &amp; ${escapeHtml(inv.brideName)}`;
}

interface Totals {
  replies: number;
  coming: number;
  declined: number;
}

async function rsvpTotals(invitationId: Types.ObjectId | string): Promise<Totals> {
  const [row] = await Rsvp.aggregate<Totals>([
    { $match: { invitation: new Types.ObjectId(String(invitationId)) } },
    {
      $group: {
        _id: null,
        replies: { $sum: 1 },
        coming: { $sum: { $cond: ['$attending', '$guests', 0] } },
        declined: { $sum: { $cond: ['$attending', 0, 1] } },
      },
    },
  ]);
  return row ?? { replies: 0, coming: 0, declined: 0 };
}

const NOTIFY_FIELDS = 'notifyTgChatId groomName brideName slug';

/** Xabarni fonda yuboradi: Telegram ishlamasa mehmonning javobi baribir saqlangan. */
function fireAndForget(task: Promise<unknown>): void {
  task.catch((err) => console.warn('Owner notification:', (err as Error).message));
}

export function notifyRsvp(
  invitationId: string,
  rsvp: { name: string; attending: boolean; guests: number },
  viaGuestLink: boolean
): void {
  fireAndForget(
    (async () => {
      const inv = await Invitation.findById(invitationId).select(NOTIFY_FIELDS);
      if (!inv?.notifyTgChatId) return;
      const totals = await rsvpTotals(inv._id as Types.ObjectId);
      const answer = rsvp.attending
        ? `keladi${rsvp.guests > 1 ? `, ${rsvp.guests} kishi` : ''}`
        : 'kela olmaydi';
      await sendToChat(
        inv.notifyTgChatId,
        [
          `📩 <b>Yangi javob</b> · ${coupleNames(inv)}`,
          '',
          `<b>${escapeHtml(rsvp.name)}</b>: ${answer}${viaGuestLink ? ' (ismli havola orqali)' : ''}`,
          '',
          `Hozircha: ${totals.coming} kishi keladi, ${totals.declined} kishi kela olmaydi (${totals.replies} ta javob).`,
        ].join('\n')
      );
    })()
  );
}

export function notifyWish(invitationId: string, wish: { name: string; message: string }): void {
  fireAndForget(
    (async () => {
      const inv = await Invitation.findById(invitationId).select(NOTIFY_FIELDS);
      if (!inv?.notifyTgChatId) return;
      const text = wish.message.length > 700 ? `${wish.message.slice(0, 700)}…` : wish.message;
      await sendToChat(
        inv.notifyTgChatId,
        [`💌 <b>Yangi tilak</b> · ${coupleNames(inv)}`, '', `<b>${escapeHtml(wish.name)}</b>:`, escapeHtml(text)].join('\n')
      );
    })()
  );
}

/** Sinov havolasi oxirgi qurilmada ochildi — egasiga bir marta aytamiz. */
export function notifyTrialFull(invitationId: string): void {
  fireAndForget(
    (async () => {
      // Atomar: bir vaqtda ikki mehmon ochsa ham xabar bitta ketadi
      const inv = await Invitation.findOneAndUpdate(
        { _id: invitationId, trialFullNotifiedAt: { $exists: false } },
        { $set: { trialFullNotifiedAt: new Date() } },
        { new: true }
      ).select(`${NOTIFY_FIELDS} ownerTgChatId`);
      const chat = inv?.notifyTgChatId;
      if (!inv || !chat) return;
      await sendToChat(
        chat,
        [
          `🔒 <b>Sinov havolasi yopildi</b> · ${coupleNames(inv)}`,
          '',
          `Havola ${TRIAL_DEVICE_LIMIT} ta qurilmada ochildi. Ularda taklifnoma ochilaveradi, yangi mehmonlar esa "tayyorlanmoqda" degan sahifani ko'radi.`,
          "Hammaga ochish uchun kabinetda to'lovni yakunlang.",
        ].join('\n')
      );
    })()
  );
}

/** Bot ulanganda tasdiq xabari. */
export async function sendLinkedMessage(chatId: number, inv: IInvitation): Promise<void> {
  await sendToChat(
    chatId,
    [
      `🔔 <b>${coupleNames(inv)}</b> taklifnomasi shu chatga ulandi.`,
      '',
      "Endi mehmonlar javob berganda yoki tilak qoldirganda shu yerga xabar keladi. To'y arafasida esa kim kelishi haqida qisqa xulosa yuboraman.",
      "O'chirish uchun kabinetda «Telegram xabarlari» blokidagi «O'chirish» tugmasini bosing.",
    ].join('\n')
  );
}

/* ---------------------------- To'y arafasidagi xulosa ---------------------------- */

const DIGEST_EVERY_MS = 30 * 60 * 1000;
/** Xulosa Toshkent vaqti bilan shu soatdan keyin yuboriladi (kechqurun, to'ydan bir kun oldin) */
const DIGEST_HOUR = 18;

/** Toshkent vaqtidagi (UTC+5) sana va soat. */
function tashkentNow(nowMs: number): { date: string; hour: number; tomorrow: string } {
  const now = new Date(nowMs + 5 * 60 * 60 * 1000);
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  return { date: now.toISOString().slice(0, 10), hour: now.getUTCHours(), tomorrow: tomorrow.toISOString().slice(0, 10) };
}

/** Vaqti kelgan xulosalarni yuboradi (`nowMs` — sinov uchun boshqa vaqt). */
export async function sendDigests(nowMs = Date.now()): Promise<void> {
  const { hour, tomorrow } = tashkentNow(nowMs);
  if (hour < DIGEST_HOUR) return;
  const due = await Invitation.find({
    status: 'published',
    date: tomorrow,
    notifyTgChatId: { $exists: true },
    digestSentAt: { $exists: false },
  }).select(`${NOTIFY_FIELDS} time venueName`);
  for (const inv of due) {
    // Avval belgilaymiz: server qayta ishga tushsa ham ikki marta yuborilmasin
    const claimed = await Invitation.updateOne(
      { _id: inv._id, digestSentAt: { $exists: false } },
      { $set: { digestSentAt: new Date() } }
    );
    if (!claimed.modifiedCount || !inv.notifyTgChatId) continue;
    const [totals, wishes] = await Promise.all([
      rsvpTotals(inv._id as Types.ObjectId),
      Wish.countDocuments({ invitation: inv._id }),
    ]);
    await sendToChat(
      inv.notifyTgChatId,
      [
        `📅 <b>Ertaga to'y</b> · ${coupleNames(inv)}`,
        `Soat ${escapeHtml(inv.time)}, ${escapeHtml(inv.venueName)}`,
        '',
        `Keladi: <b>${totals.coming} kishi</b>`,
        `Kela olmaydi: ${totals.declined} kishi`,
        `Javoblar: ${totals.replies} ta, tilaklar: ${wishes} ta`,
        '',
        `Ro'yxat kabinetda. Havola: ${escapeHtml(publicLink(inv.slug))}`,
      ].join('\n')
    );
  }
}

let digestTimer: NodeJS.Timeout | null = null;

export function startOwnerDigest(): void {
  if (digestTimer || !process.env.TG_BOT_TOKEN) return;
  const run = () => void sendDigests().catch((err) => console.warn('Owner digest:', (err as Error).message));
  digestTimer = setInterval(run, DIGEST_EVERY_MS);
  digestTimer.unref();
  setTimeout(run, 60_000).unref();
}
