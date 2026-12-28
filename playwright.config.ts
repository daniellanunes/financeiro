import { defineConfig } from '@playwright/test'

// A demonstração roda na versão compilada, com a CSP da Vercel. O login roda contra os emuladores.
const login = process.env.PARTE === 'login'

export default defineConfig({
  testDir: 'e2e',
  testMatch: login ? 'login.spec.ts' : 'demonstracao.spec.ts',
  outputDir: login ? 'test-results/login' : 'test-results/demonstracao',
  fullyParallel: true,
  workers: login ? 2 : 4,
  timeout: 20_000,
  use: { channel: 'chrome', locale: 'pt-BR', timezoneId: 'America/Sao_Paulo', baseURL: login ? 'http://127.0.0.1:5174' : 'http://127.0.0.1:4173' },
  webServer: login
    ? { command: 'npx vite --mode emulador --port 5174 --strictPort --host 127.0.0.1', url: 'http://127.0.0.1:5174' }
    : { command: 'node e2e/servidor.mjs', url: 'http://127.0.0.1:4173' },
})
