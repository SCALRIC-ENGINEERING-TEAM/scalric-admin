import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  // Read the single .env.local at the repository root (only VITE_ variables reach the browser).
  envDir: '..',
  server: { port: 5173 },
  build: { sourcemap: true },
});
