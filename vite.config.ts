import { defineConfig } from 'vitest/config';
import { loadEnv } from 'vite';
import { dominioContent } from './build/contentPlugin';
import { katexFonts } from './build/katexFonts';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

export default defineConfig(({ mode }) => ({
  // Rutas relativas: la app se sirve desde el WebView de Capacitor.
  base: './',
  plugins: [katexFonts(), react(), dominioContent({ root: process.cwd(), coursesEnv: loadEnv(mode, process.cwd(), 'VITE_').VITE_DOMINIO_COURSES })],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    // WebViews de Android antiguos: mantener la salida conservadora.
    target: 'es2020',
    cssTarget: 'chrome90',
    chunkSizeWarningLimit: 1200,
  },
  server: { host: '127.0.0.1', port: 5173, strictPort: false },
  preview: { host: '127.0.0.1', port: 4173, strictPort: false },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'],
    testTimeout: 30000,
  },
}));
