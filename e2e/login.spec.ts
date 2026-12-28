import { expect, test, type Page } from '@playwright/test'

const AUTH = 'http://127.0.0.1:9099'
const senha = 'senha-de-teste-1'

async function criarConta(page: Page, email: string) {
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
  await page.getByRole('button', { name: 'Já confirmei' }).click()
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
  await criarConta(page, `b${Date.now()}@teste.test`)
  await expect(page.getByText('Segredo da A')).toHaveCount(0)

  await page.getByRole('link', { name: 'Ajustes' }).click()
  await page.getByRole('button', { name: 'Sair' }).click()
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
