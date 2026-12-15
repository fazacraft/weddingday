import { Schema, model, Document, Types } from 'mongoose';
import { invalidate, invalidatePrefix, wishesKey } from '../services/publicCache';

export interface IWish extends Document {
  invitation: Types.ObjectId;
  name: string;
  message: string;
  /** Admin yashirgan tilak mehmonlarga ko'rinmaydi (so'kinish va h.k.) */
  hidden: boolean;
  createdAt: Date;
}

const wishSchema = new Schema<IWish>(
  {
    invitation: {
      type: Schema.Types.ObjectId,
      ref: 'Invitation',
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    hidden: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// Admin paneldagi umumiy ro'yxat yangilari birinchi tartiblanadi
wishSchema.index({ createdAt: -1 });
// Taklifnoma sahifasidagi ro'yxat: shu taklifnomaniki, yangisi birinchi
wishSchema.index({ invitation: 1, createdAt: -1 });

/*
 * Mehmonlarga ko'rinadigan tilaklar keshi (services/publicCache) har qanday
 * o'zgarishda tozalanadi: yangi tilak, admin yashirishi/qaytarishi, o'chirish.
 */
function dropWishes(invitation: unknown): void {
  if (invitation) invalidate(wishesKey(String(invitation)));
  else invalidatePrefix(wishesKey(''));
}
wishSchema.post('save', function (doc) {
  dropWishes(doc.invitation);
});
wishSchema.post(['findOneAndUpdate', 'findOneAndDelete'], function (doc: IWish | null) {
  dropWishes(doc?.invitation ?? (this.getFilter() as { invitation?: unknown }).invitation);
});
wishSchema.post(['updateOne', 'updateMany', 'deleteMany'], function () {
  dropWishes((this.getFilter() as { invitation?: unknown }).invitation);
});
wishSchema.post('deleteOne', { document: false, query: true }, function () {
  dropWishes((this.getFilter() as { invitation?: unknown }).invitation);
});
wishSchema.post('deleteOne', { document: true, query: false }, function (doc: IWish) {
  dropWishes(doc.invitation);
});

export const Wish = model<IWish>('Wish', wishSchema);
