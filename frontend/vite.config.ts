import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { defineConfig } from 'vite';

// Keep browser calls same-origin in both environments. IIS already handles /api.
const local = {
  host: '127.0.0.1',
  strictPort: true,
  cors: false,
  proxy: { '/api': 'http://127.0.0.1:8000' },
};

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': path.resolve(import.meta.dirname, '.') } },
  server: {
    ...local, port: 3000,
    fs: { allow: [import.meta.dirname] },
    hmr: process.env.DISABLE_HMR !== 'true',
  },
  preview: { ...local, port: 4173 },
});
