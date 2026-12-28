import { expect, test, type Page } from '@playwright/test'

const problemas = new WeakMap<Page, string[]>()
test.beforeEach(async ({ page }) => {
  const lista: string[] = []
  problemas.set(page, lista)
  page.on('console', m => m.type() === 'error' && lista.push(m.text()))
  page.on('pageerror', e => lista.push(String(e)))
})
test.afterEach(async ({ page }) => expect(problemas.get(page), 'erros no console, inclusive de CSP').toEqual([]))

const abrir = async (page: Page) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Ver demonstração' }).click()
  await expect(page.getByTestId('saldo')).toHaveText('R$ 4.816,20')
}

test('lançar, editar e excluir mudam o saldo', async ({ page }) => {
  await abrir(page)
  await page.getByRole('button', { name: 'Lançar', exact: true }).click()
  await page.getByRole('button', { name: 'Adicionar' }).click()
  await expect(page.getByText('Digite um valor como 45,90.')).toBeVisible()
  await page.getByLabel('Valor em reais').fill('50,00')
  await page.getByLabel('Descrição').fill('<img src=x onerror=alert(1)>')
  await page.getByRole('button', { name: 'Adicionar' }).click()
  await expect(page.getByTestId('saldo')).toHaveText('R$ 4.766,20')
  await page.getByRole('button', { name: /^Editar <img/ }).click()
  await page.getByLabel('Valor em reais').fill('1.000')
  await page.getByRole('radio', { name: 'Entrada' }).check()
  await page.getByRole('button', { name: 'Salvar' }).click()
  await expect(page.getByTestId('saldo')).toHaveText('R$ 5.816,20')
  await page.getByRole('button', { name: /^Editar <img/ }).click()
  await page.getByRole('button', { name: 'Excluir' }).click()
  await page.getByRole('button', { name: 'Confirmar exclusão' }).click()
  await expect(page.getByTestId('saldo')).toHaveText('R$ 4.816,20')
})

test('data: ano de dois dígitos é recusado e digitar não desmarca o pagamento', async ({ page }) => {
  await abrir(page)
  await page.getByRole('button', { name: 'Lançar', exact: true }).click()
  await page.getByLabel('Valor em reais').fill('10')
  await page.getByLabel('Data').fill('2026-12-30')
  await page.getByLabel('Data').fill('2026-12-15')
  await expect(page.getByLabel('Já foi pago')).toBeChecked()
  await page.getByLabel('Data').fill('0026-12-15')
  await page.getByRole('button', { name: 'Adicionar' }).click()
  await expect(page.getByText('Escolha uma data entre 2000 e 2099.')).toBeVisible()
})

test('trocar de tema mantém o saldo e a escolha continua depois de recarregar', async ({ page }) => {
  await abrir(page)
  for (const [nome, classe] of [['Azulejo', 'azulejo'], ['Jardim', 'jardim']] as const) {
    await page.getByRole('button', { name: `Tema ${nome}` }).click()
    await expect(page.locator('body')).toHaveClass(classe)
    await expect(page.getByTestId('saldo')).toHaveText('R$ 4.816,20')
  }
  await page.reload()
  await expect(page.locator('body')).toHaveClass('jardim')
  await expect(page.getByRole('button', { name: /^Mercado, R\$/ })).toBeVisible()
})

test('cada espaço mostra o que é seu', async ({ page }) => {
  await abrir(page)
  await page.getByRole('button', { name: 'MEI', exact: true }).click()
  await expect(page.getByTestId('saldo')).toHaveText('R$ 5.292,95')
  await expect(page.getByText('78% usado.')).toBeVisible()
  await page.getByRole('button', { name: 'Empresa', exact: true }).click()
  await expect(page.getByTestId('saldo')).toHaveText('R$ 32.240,00')
  await expect(page.getByText('A receber')).toBeVisible()
  await expect(page.getByTestId('previsto')).toHaveText('R$ 36.780,00')
})

test('Lançamentos: pagar uma conta muda o saldo; o mês navega', async ({ page }) => {
  await abrir(page)
  await page.getByRole('link', { name: 'Lançamentos' }).click()
  await page.getByRole('button', { name: 'Marcar Energia como pago' }).click()
  await page.getByRole('button', { name: 'Próximo mês' }).click()
  await expect(page.getByRole('heading', { name: 'janeiro de 2027' })).toBeVisible()
  await expect(page.getByText('Nenhum lançamento neste mês.')).toBeVisible()
  await page.getByRole('link', { name: 'Início' }).click()
  // Vence no dia 29, depois de hoje: continua só no previsto.
  await expect(page.getByTestId('saldo')).toHaveText('R$ 4.816,20')
  await expect(page.getByTestId('previsto')).toHaveText('R$ 4.901,90')
})

test('Ajustes: saldo inicial, valor inválido e baixar dados', async ({ page }) => {
  await abrir(page)
  await page.getByRole('link', { name: 'Ajustes' }).click()
  await page.getByLabel('Pessoal').fill('abc')
  await page.getByRole('button', { name: 'Salvar' }).click()
  await expect(page.getByText(/Confira o saldo inicial de Pessoal/)).toBeVisible()
  await page.getByLabel('Pessoal').fill('0')
  await page.getByRole('button', { name: 'Salvar' }).click()
  await expect(page.getByText('Alterações salvas.')).toBeVisible()
  const baixa = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Baixar meus dados' }).click()
  expect((await baixa).suggestedFilename()).toBe('tostao-meus-dados.json')
  await page.getByRole('link', { name: 'Início' }).click()
  await expect(page.getByTestId('saldo')).toHaveText('R$ 2.973,70')
})

test('o assistente recusa chave secreta e entrega a variável', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Configurar o login' }).click()
  await expect(page.getByLabel('Regras do Firestore')).toHaveValue(/lancamentoValido/)
  const campo = page.getByLabel('Configuração do Firebase')
  await campo.fill('{"type":"service_account","private_key":"x"}')
  await expect(page.getByRole('alert')).toContainText('chave secreta')
  await campo.fill('const firebaseConfig = { apiKey: "AIzaExemplo_123", authDomain: "meu-app.firebaseapp.com", projectId: "meu-app", appId: "1:123:web:abc" };')
  await expect(page.getByText('VITE_FIREBASE_CONFIG')).toBeVisible()
  await expect(page.getByText('{"apiKey":"AIzaExemplo_123","authDomain":"meu-app.firebaseapp.com"')).toBeVisible()
})

test('abre sem internet depois da primeira visita', async ({ page, context }) => {
  await abrir(page)
  await page.evaluate(() => navigator.serviceWorker.ready)
  await expect.poll(() => page.evaluate(async () => (await caches.keys()).length)).toBeGreaterThan(0)
  await page.reload()
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByTestId('saldo')).toHaveText('R$ 4.816,20')
})

for (const largura of [320, 390, 900, 1440]) {
  test(`nada vaza para os lados em ${largura} px`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize({ width: largura, height: 844 })
    const conferir = async (onde: string) =>
      // Mede cada botão, link e título: a barra fixa não aumenta a largura da página quando vaza.
      expect(await page.evaluate(() => [...document.querySelectorAll('button,a,h1,h2,dd,input,.valor')]
        .filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1) }).map(e => e.outerHTML.slice(0, 80))
        .concat(document.documentElement.scrollWidth > innerWidth ? ['página'] : [])), onde).toEqual([])
    await page.goto('/')
    await conferir('entrada')
    await abrir(page)
    for (const tema of ['Cédula', 'Azulejo', 'Jardim']) {
      await page.getByRole('button', { name: `Tema ${tema}` }).click()
      for (const espaco of ['Pessoal', 'MEI', 'Empresa']) {
        await page.getByRole('button', { name: espaco, exact: true }).click()
        // Sem espera: os dados dos três espaços já estão abertos.
        expect(await page.getByTestId('saldo').count(), 'a troca não pisca').toBe(1)
        await conferir(`${tema} ${espaco}`)
        await page.screenshot({ path: `capturas/${largura}-${tema}-${espaco}.png` })
      }
      for (const tela of ['Lançamentos', 'Ajustes', 'Início']) {
        await page.getByRole('link', { name: tela }).click()
        await conferir(`${tema} ${tela}`)
        if (tela !== 'Início') await page.screenshot({ path: `capturas/${largura}-${tema}-${tela}.png` })
      }
    }
  })
}
