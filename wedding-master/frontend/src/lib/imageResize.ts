/*
 * Rasmni yuklashdan oldin brauzerning o'zida kichraytirish.
 *
 * Telefon rasmi 3–8 MB, server esa mehmonlarga ko'pi bilan 1600 px'lik nusxani
 * beradi. Internetdan yuborish sekin (O'zbekistondan serverga ~0.06–0.09 MB/s),
 * shuning uchun ortiqcha piksellarni yubormaymiz: uzun tomoni 2400 px, JPEG 0.85.
 * Har qanday muammoda asl fayl o'zi yuboriladi.
 */

const MAX_EDGE = 2400;
const QUALITY = 0.85;
/** Bundan kichik va o'lchami me'yorda bo'lsa — tegmaymiz */
const SMALL_BYTES = 700 * 1024;
const RESIZABLE = new Set(["image/jpeg", "image/png", "image/webp"]);

type Source = { image: CanvasImageSource; width: number; height: number; close: () => void };

async function decode(file: File): Promise<Source> {
  if (typeof createImageBitmap === "function") {
    try {
      // EXIF bo'yicha burish — telefon rasmi yonboshlab qolmasin
      const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
      return { image: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() };
    } catch {
      /* eski brauzer — pastdagi <img> yo'li */
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    await img.decode();
    return { image: img, width: img.naturalWidth, height: img.naturalHeight, close: () => URL.revokeObjectURL(url) };
  } catch (err) {
    URL.revokeObjectURL(url);
    throw err;
  }
}

/** Shaffof piksel bormi (PNG/WebP logotip va h.k.) — bunday rasm JPEG'ga aylantirilmaydi. */
function hasAlpha(ctx: CanvasRenderingContext2D, width: number, height: number): boolean {
  const data = ctx.getImageData(0, 0, width, height).data;
  for (let i = 3; i < data.length; i += 4) if (data[i] < 255) return true;
  return false;
}

function toBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", QUALITY));
}

export async function shrinkImage(file: File): Promise<File> {
  if (!RESIZABLE.has(file.type)) return file;
  let source: Source | null = null;
  try {
    source = await decode(file);
    const { width, height } = source;
    const scale = Math.min(1, MAX_EDGE / Math.max(width, height));
    if (scale === 1 && file.size <= SMALL_BYTES) return file;
    const w = Math.max(1, Math.round(width * scale));
    const h = Math.max(1, Math.round(height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(source.image, 0, 0, w, h);
    if (file.type !== "image/jpeg" && hasAlpha(ctx, w, h)) return file;
    const blob = await toBlob(canvas);
    canvas.width = canvas.height = 0;
    if (!blob || blob.size >= file.size) return file;
    const name = file.name.replace(/\.[^.]+$/, "") + ".jpg";
    return new File([blob], name, { type: "image/jpeg", lastModified: file.lastModified });
  } catch {
    return file;
  } finally {
    source?.close();
  }
}
