// Vaqtinchalik: lokal frontend, ma'lumot prod API'dan (faqat ko'rish uchun)
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
const T = { target: 'https://beluga.uz', changeOrigin: true, secure: true };
export default defineConfig({ plugins: [react()], server: { port: 5175, host: true, proxy: { '/api': T, '/uploads': T } } });
