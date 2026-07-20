import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vite configuration for the React 18 SPA.
// The dev server proxies all /api requests to the Express backend so the
// browser can call relative URLs (e.g. axios baseURL '/api') without CORS.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
  // Vitest configuration (test runner deps are installed for later test tasks).
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./tests/utils/setupTests.js'],
  },
});
