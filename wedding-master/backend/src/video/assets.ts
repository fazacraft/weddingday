import fs from 'fs';
import fsp from 'fs/promises';
import path from 'path';
import sharp from 'sharp';
import { GlobalFonts, loadImage } from '@napi-rs/canvas';
import type { Loader } from './renderer';

/** backend/assets — shriftlar va eksport qilingan shablon bezaklari. */
export const ASSETS_DIR = path.resolve(__dirname, '../../assets');

/**
 * Shablonlarning ochiq fayllari (rasmlar, musiqa). Lokalda frontend/public,
 * Docker'da esa faqat build natijasi (frontend/dist) bor.
 */
export function webDir(): string {
  const root = path.resolve(__dirname, '../../../frontend');
  const pub = path.join(root, 'public');
  return fs.existsSync(pub) ? pub : path.join(root, 'dist');
}

/** "video:<nom>" va "web:/yo'l" manzillarini diskdagi faylga aylantiradi. */
export function resolveAsset(src: string, web = webDir()): string {
  if (src.startsWith('video:')) return path.join(ASSETS_DIR, 'video', path.basename(src.slice(6)));
  if (src.startsWith('web:')) {
    const rel = path.normalize(src.slice(4)).replace(/^([/\\])+/, '');
    if (rel.startsWith('..')) throw new Error(`Bad asset path: ${src}`);
    return path.join(web, rel);
  }
  return src;
}

/**
 * Rasmni kerakli o'lchamda tayyorlab canvas'ga beradi. SVG kerakli aniqlikda
 * rasterlanadi; foto EXIF bo'yicha buriladi va (height berilsa) yuzlarga qarab qirqiladi.
 */
export function createLoader(web = webDir()): Loader {
  return async ({ src, width, height, color }) => {
    const file = resolveAsset(src, web);
    try {
      let input: Buffer | string = file;
      let options: sharp.SharpOptions = { failOn: 'none' };
      if (file.toLowerCase().endsWith('.svg')) {
        let svg = await fsp.readFile(file, 'utf8');
        if (color) svg = svg.replace(/currentColor/g, color);
        const meta = await sharp(Buffer.from(svg)).metadata();
        const density = Math.min(2400, Math.max(72, (72 * width) / (meta.width || width)));
        input = Buffer.from(svg);
        options = { ...options, density };
      }
      let pipeline = sharp(input, options).rotate();
      pipeline = height
        ? pipeline.resize(width, height, { fit: 'cover', position: sharp.strategy.attention })
        : pipeline.resize({ width });
      const png = await pipeline.png().toBuffer();
      return await loadImage(png);
    } catch (err) {
      console.warn(`video: rasm yuklanmadi (${src}):`, (err as Error).message);
      return null;
    }
  };
}

let fontsReady = false;
export function registerFonts(): void {
  if (fontsReady) return;
  const dir = path.join(ASSETS_DIR, 'fonts');
  for (const file of fs.readdirSync(dir)) {
    if (file.endsWith('.ttf')) GlobalFonts.registerFromPath(path.join(dir, file));
  }
  fontsReady = true;
}
