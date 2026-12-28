import { expect, test, type Page } from '@playwright/test'

const AUTH = 'http://127.0.0.1:9099'
const senha = 'senha-de-teste-1'

async function criarConta(page: Page, email: string, recarregar = false) {
  await page.goto('/')
  await page.getByRole('button', { name: 'Quero criar uma conta' }).click()
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Senha').fill(senha)
  await page.getByRole('button', { name: 'Criar conta', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Confirme seu e-mail' })).toBeVisible()
  await page.getByRole('button', { name: 'Já confirmei' }).click()
  await expect(page.getByText(/Ainda não recebemos/)).toBeVisible()
  await expect.poll(async () => {
    const { oobCodes } = await (await fetch(`${AUTH}/emulator/v1/projects/demo-tostao/oobCodes`)).json()
    const link = oobCodes.find((c: { email: string }) => c.email === email)?.oobLink
    return link ? (await fetch(link)).ok : false
  }).toBe(true)
  if (recarregar) await page.reload()
  else await page.getByRole('button', { name: 'Já confirmei' }).click()
  await page.getByRole('button', { name: /^Azulejo/ }).click()
  await expect(page.getByTestId('saldo')).toHaveText('R$ 0,00')
}

const lancar = async (page: Page, valor: string, descricao: string) => {
  await page.getByRole('button', { name: 'Lançar', exact: true }).click()
  await page.getByLabel('Valor em reais').fill(valor)
  await page.getByLabel('Descrição').fill(descricao)
  await page.getByRole('button', { name: 'Adicionar' }).click()
}

test('a conta B não vê nada da conta A no mesmo navegador', async ({ page }) => {
  const a = `a${Date.now()}@teste.test`
  await criarConta(page, a)
  await expect(page.getByText('Seu mês começa no primeiro lançamento')).toBeVisible()
  await lancar(page, '12,34', 'Segredo da A')
  await expect(page.getByTestId('saldo')).toHaveText('−R$ 12,34')
  await page.reload()
  await expect(page.locator('body')).toHaveClass('azulejo')
  await expect(page.getByTestId('saldo')).toHaveText('−R$ 12,34')
  // Nenhum lançamento gravado no aparelho.
  expect((await page.evaluate(() => indexedDB.databases())).filter(d => d.name?.startsWith('firestore'))).toEqual([])

  await page.getByRole('link', { name: 'Ajustes' }).click()
  await page.getByRole('button', { name: 'Sair' }).click()
  await expect(page.getByRole('heading', { name: 'Seu dinheiro, desenhado.' })).toBeVisible()
  await criarConta(page, `b${Date.now()}@teste.test`)
  await expect(page.getByText('Segredo da A')).toHaveCount(0)

  await page.getByRole('link', { name: 'Ajustes' }).click()
  await page.getByRole('button', { name: 'Sair' }).click()
  await expect(page.getByRole('heading', { name: 'Seu dinheiro, desenhado.' })).toBeVisible()
  await page.getByLabel('E-mail').fill(a)
  await page.getByLabel('Senha').fill('errada-123')
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page.getByText('E-mail ou senha não conferem.')).toBeVisible()
  await page.getByLabel('Senha').fill(senha)
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page.getByText('Segredo da A')).toBeVisible()
})

test('excluir a conta apaga os lançamentos e o usuário', async ({ page }) => {
  const email = `x${Date.now()}@teste.test`
  await criarConta(page, email)
  await lancar(page, '99', 'Vai sumir')
  await expect(page.getByTestId('saldo')).toHaveText('−R$ 99,00')
  await page.getByRole('link', { name: 'Ajustes' }).click()
  await page.getByRole('button', { name: 'Excluir minha conta' }).click()
  await page.getByLabel('Digite sua senha para confirmar').fill('errada-123')
  await page.getByRole('button', { name: 'Excluir tudo' }).click()
  await expect(page.getByText('E-mail ou senha não conferem.')).toBeVisible()
  await page.getByLabel('Digite sua senha para confirmar').fill(senha)
  await page.getByRole('button', { name: 'Excluir tudo' }).click()
  await expect(page.getByRole('heading', { name: 'Seu dinheiro, desenhado.' })).toBeVisible()
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Senha').fill(senha)
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page.getByText('E-mail ou senha não conferem.')).toBeVisible()
  const r = await fetch('http://127.0.0.1:8080/v1/projects/demo-tostao/databases/(default)/documents:runQuery', {
    method: 'POST', headers: { Authorization: 'Bearer owner' },
    body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'lancamentos', allDescendants: true }], where: { fieldFilter: { field: { fieldPath: 'descricao' }, op: 'EQUAL', value: { stringValue: 'Vai sumir' } } } } }),
  })
  expect((await r.json()).filter((l: { document?: unknown }) => l.document)).toEqual([])
})

const cair = (page: Page) => page.route('**/127.0.0.1:8080/**', r => r.abort())

test('sem conexão ao abrir, o perfil não é tratado como novo', async ({ page }) => {
  test.setTimeout(45_000)
  await criarConta(page, `o${Date.now()}@teste.test`)
  await lancar(page, '10', 'Antes da queda')
  await expect(page.getByTestId('saldo')).toHaveText('−R$ 10,00')
  await cair(page)
  await page.reload()
  await expect(page.getByText(/A conexão está demorando/)).toBeVisible({ timeout: 10_000 })
  // O Firestore desiste do servidor em 10 s e entrega um documento vazio do cache.
  await page.waitForTimeout(5_000)
  await expect(page.getByRole('heading', { name: 'Escolha o seu Tostão' })).toHaveCount(0)
  await expect(page.getByTestId('saldo')).toHaveCount(0)
  await page.unroute('**/127.0.0.1:8080/**')
  await expect(page.getByTestId('saldo')).toHaveText('−R$ 10,00', { timeout: 20_000 })
})

test('gravação sem conexão avisa que ainda não foi salva', async ({ page }) => {
  await criarConta(page, `g${Date.now()}@teste.test`)
  await cair(page)
  await lancar(page, '10', 'Pendente')
  await expect(page.getByText(/ainda não foram salvas/)).toBeVisible()
  await page.getByRole('link', { name: 'Ajustes' }).click()
  await page.getByRole('button', { name: 'Salvar' }).click()
  await expect(page.getByText('Alterações salvas.')).toHaveCount(0)
  page.once('dialog', d => d.dismiss())
  await page.getByRole('button', { name: 'Sair' }).click()
  await expect(page.getByRole('heading', { name: 'Ajustes' })).toBeVisible()
})

test('confirmar o e-mail e recarregar já libera o acesso', async ({ page }) => {
  await criarConta(page, `r${Date.now()}@teste.test`, true)
})

test('falha ao excluir a conta aparece e dá para tentar de novo', async ({ page }) => {
  await criarConta(page, `f${Date.now()}@teste.test`)
  await page.getByRole('link', { name: 'Ajustes' }).click()
  await page.route('**/accounts:delete**', r => r.abort())
  await page.getByRole('button', { name: 'Excluir minha conta' }).click()
  await page.getByLabel('Digite sua senha para confirmar').fill(senha)
  await page.getByRole('button', { name: 'Excluir tudo' }).click()
  await expect(page.getByText(/A exclusão não terminou/)).toBeVisible()
  await page.unroute('**/accounts:delete**')
  await page.getByRole('button', { name: 'Tentar de novo' }).click()
  await expect(page.getByRole('heading', { name: 'Seu dinheiro, desenhado.' })).toBeVisible()
})
