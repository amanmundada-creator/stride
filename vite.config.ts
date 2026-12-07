import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// GitHub Pages serves the app from /<repo>/; the deploy workflow sets BASE_PATH.
const base = process.env.BASE_PATH ?? '/'

export default defineConfig({
  base,
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      // Our own service worker (src/sw.ts) so notification taps open the right screen.
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      injectManifest: {
        // Precache the app shell, icons and the Latin font files so it works fully offline.
        globPatterns: ['**/*.{js,css,html,ico,png,svg}', '**/*-latin-wght-normal-*.woff2'],
        // The dashboard isn't part of the installed app.
        globIgnores: ['results.html', '**/results-*.js', '**/results-*.css'],
      },
      includeAssets: ['favicon.svg', 'apple-touch-icon-180x180.png'],
      manifest: {
        name: 'Stride',
        short_name: 'Stride',
        description: 'Yearly goals, three small steps a day, and a journal only you can read.',
        theme_color: '#2a1670',
        background_color: '#2a1670',
        display: 'standalone',
        orientation: 'portrait',
        start_url: base,
        scope: base,
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  // Two pages: the app, and the researcher dashboard (results.html, outside the app's navigation).
  build: { rollupOptions: { input: { main: 'index.html', results: 'results.html' } } },
  // The coach server (server/index.ts) runs on 8787; the dev server forwards /api to it.
  server: { port: 5190, proxy: { '/api': 'http://localhost:8787' } },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'tests/**/*.test.ts', 'server/**/*.test.ts'],
    setupFiles: ['tests/setup.ts'],
  },
})
