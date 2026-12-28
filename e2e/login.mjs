// Regras e login usam o mesmo emulador, um depois do outro.
import { execSync } from 'node:child_process'
execSync('npx vitest run testes-regras', { stdio: 'inherit' })
execSync('npx playwright test', { stdio: 'inherit', env: { ...process.env, PARTE: 'login' } })
