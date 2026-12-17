import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Frontend-only Vite setup. No API routes, no Node server code.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
  },
  preview: {
    port: 4173,
  },
  build: {
    target: 'es2019',
    sourcemap: false,
  },
});
