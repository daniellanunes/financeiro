import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

/** Tudo que começa com VITE_ fica público no site. Uma chave secreta ali interrompe a publicação. */
function recusarSegredos(modo: string) {
  for (const [nome, valor] of Object.entries(loadEnv(modo, process.cwd(), 'VITE_'))) {
    if (/private_key|service_account|client_secret|BEGIN [A-Z ]*PRIVATE KEY/i.test(valor)) {
      throw new Error(`${nome} contém uma chave secreta e ficaria pública no site. Remova a variável e apague essa chave no Google Cloud.`)
    }
  }
}

export default defineConfig(({ mode }) => {
  recusarSegredos(mode)
  return {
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
  }
})
