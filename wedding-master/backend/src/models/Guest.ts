import crypto from 'crypto';
import { Schema, model, Document, Types } from 'mongoose';

/** Bitta taklifnomadagi ismli havolalar chegarasi. */
export const GUESTS_MAX = 500;

/**
 * Mehmonga ismli havola: /<slug>?m=<code>. Taklifnoma mehmonga ismi bilan
 * murojaat qiladi, egasi kabinetda kim ochgani va kim javob berganini ko'radi.
 */
export interface IGuest extends Document {
  invitation: Types.ObjectId;
  name: string;
  code: string;
  openCount: number;
  firstOpenedAt?: Date;
  lastOpenedAt?: Date;
  /** Shu havola orqali berilgan oxirgi javob */
  rsvp?: { attending: boolean; guests: number; at: Date };
  createdAt: Date;
}

const guestSchema = new Schema<IGuest>(
  {
    invitation: { type: Schema.Types.ObjectId, ref: 'Invitation', required: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    code: { type: String, required: true },
    openCount: { type: Number, default: 0 },
    firstOpenedAt: { type: Date },
    lastOpenedAt: { type: Date },
    rsvp: {
      type: new Schema({ attending: Boolean, guests: Number, at: Date }, { _id: false }),
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// Havola bo'yicha qidirish va kabinetdagi ro'yxat (qo'shilgan tartibda)
guestSchema.index({ invitation: 1, code: 1 }, { unique: true });
guestSchema.index({ invitation: 1, createdAt: 1 });

/** O'qish oson, adashtiradigan belgilarsiz (0/o, 1/l/i): "k3x9p2". */
const CODE_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
export const GUEST_CODE_RE = /^[a-z0-9]{6}$/;

export function newGuestCode(): string {
  let code = '';
  for (let i = 0; i < 6; i += 1) code += CODE_ALPHABET[crypto.randomInt(CODE_ALPHABET.length)];
  return code;
}

export const Guest = model<IGuest>('Guest', guestSchema);
