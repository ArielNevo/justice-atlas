import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base יחסי כדי שהאתר יעבוד גם ב-GitHub Pages תחת תת-נתיב
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { chunkSizeWarningLimit: 900 },
});
