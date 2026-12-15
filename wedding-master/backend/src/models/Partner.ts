import { Schema, model, Document } from 'mongoose';

/**
 * Hamkor (fotostudiya, to'yxona, tashkilotchi...). Uning kodi bilan kelgan
 * mijoz chegirma oladi (`discount`), hamkor esa har bir to'langan va
 * tasdiqlangan taklifnomadan ulush oladi (`commission`). Ikkalasi so'mda.
 * Ulush taklifnomaga kod qo'llangan paytdagi shartlar bilan yoziladi.
 */
export interface IPartner extends Document {
  code: string;
  name: string;
  /** Telegram yoki telefon — admin uchun eslatma */
  contact: string;
  discount: number;
  commission: number;
  active: boolean;
  note: string;
  /** Hamkorga to'lab berilgan summalar */
  payouts: { amount: number; at: Date; note: string }[];
  createdAt: Date;
}

export const PARTNER_CODE_RE = /^[A-Z0-9]{3,20}$/;

/** Foydalanuvchi kiritgan kod: bo'sh joy va kichik harflar farq qilmaydi. */
export function normalizePartnerCode(raw: unknown): string {
  return typeof raw === 'string' ? raw.trim().toUpperCase().replace(/\s+/g, '') : '';
}

const partnerSchema = new Schema<IPartner>(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    contact: { type: String, default: '', trim: true, maxlength: 120 },
    discount: { type: Number, default: 0, min: 0 },
    commission: { type: Number, default: 0, min: 0 },
    active: { type: Boolean, default: true },
    note: { type: String, default: '', trim: true, maxlength: 500 },
    payouts: {
      type: [{ amount: { type: Number, min: 1 }, at: Date, note: { type: String, default: '' }, _id: false }],
      default: [],
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const Partner = model<IPartner>('Partner', partnerSchema);
