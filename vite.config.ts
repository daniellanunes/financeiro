import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['icone.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Tostão, gestor financeiro',
        short_name: 'Tostão',
        description: 'Seu dinheiro desenhado: vida pessoal, MEI e empresa.',
        lang: 'pt-BR',
        start_url: '/',
        display: 'standalone',
        background_color: '#f4d6cd',
        theme_color: '#f4d6cd',
        icons: [
          { src: 'icone-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icone-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icone-mascara-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      // Só os arquivos do aplicativo vão para o cache. Dados financeiros nunca.
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff2}'], navigateFallbackDenylist: [/^\/__\//] },
    }),
  ],
})
