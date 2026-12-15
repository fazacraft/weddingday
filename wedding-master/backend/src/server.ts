import 'dotenv/config';
import http from 'http';
import mongoose from 'mongoose';
import app from './app';
import { initSocket } from './socket';
import { prepareMusicLibrary } from './services/musicLibrary';
import { startBackupSchedule } from './services/backup';
import { startOwnerDigest } from './services/ownerNotify';
import { getTemplateSettings } from './services/templateSettings';
import { getShowcase } from './services/showcase';

const PORT = Number(process.env.PORT ?? 5000);
const MONGODB_URI = process.env.MONGODB_URI ?? 'mongodb://localhost:27017/wedding';

const httpServer = http.createServer(app);
initSocket(httpServer);

mongoose
  // Baza uzoqda: yangi ulanish ochish bir necha aylanish (≈1 s) — bir nechtasi
  // oldindan ochiq tursin, deploy'dan keyingi birinchi parallel so'rovlar kutmasin
  .connect(MONGODB_URI, { minPoolSize: 4 })
  .then(() => {
    console.log('MongoDB connected');
    prepareMusicLibrary().catch((err) => console.error('Music library setup failed:', err));
    // Har sahifada kerak bo'ladigan ma'lumot birinchi mehmondan oldin keshga
    getTemplateSettings().catch(() => {});
    getShowcase().catch(() => {});
    startBackupSchedule();
    startOwnerDigest();
    httpServer.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  });
