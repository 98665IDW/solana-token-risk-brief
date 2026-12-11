import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    // Local dev convenience: `vercel dev` serves /api natively. Plain `vite`
    // has no /api route, so the app falls back to clearly-labeled demo data.
    port: 5173,
  },
});
