import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      // Never serve cached app shell for API routes or auth redirects.
      workbox: { navigateFallbackDenylist: [/^\/api\//] },
      includeAssets: ['apple-touch-icon.png', 'icon-192.png', 'icon-512.png'],
      manifest: {
        name: 'Nexo',
        short_name: 'Nexo',
        description: 'Personal language learning with SRS flashcards',
        theme_color: '#6b5cf6',
        background_color: '#f5f5f7',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
    }),
  ],
  base: './',
  // Development: the API runs on port 3000 (npm run dev:server); Vite forwards /api to it.
  server: {
    proxy: { '/api': 'http://localhost:3000' },
  },
});
