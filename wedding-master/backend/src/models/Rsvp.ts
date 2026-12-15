import { Schema, model, Document, Types } from 'mongoose';

export interface IRsvp extends Document {
  invitation: Types.ObjectId;
  name: string;
  attending: boolean;
  guests: number;
  /** Ismli havola orqali javob bergan bo'lsa — o'sha mehmon */
  guest?: Types.ObjectId;
  createdAt: Date;
}

const rsvpSchema = new Schema<IRsvp>(
  {
    invitation: {
      type: Schema.Types.ObjectId,
      ref: 'Invitation',
      required: true,
    },
    name: { type: String, required: true, trim: true },
    attending: { type: Boolean, required: true },
    guests: { type: Number, default: 1, min: 1, max: 20 },
    guest: { type: Schema.Types.ObjectId, ref: 'Guest' },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// Kabinetdagi ro'yxat: shu taklifnomaniki, yangisi birinchi
rsvpSchema.index({ invitation: 1, createdAt: -1 });

export const Rsvp = model<IRsvp>('Rsvp', rsvpSchema);
