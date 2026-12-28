import { expect, it } from 'vitest'
import { centroide, crescer, disporRosaceas, moldura, plantar } from './geometria'

const cats = [['Casa', 1770], ['Mercado', 1510], ['Presentes', 735], ['Transporte', 590], ['Lazer', 434], ['Saúde', 348], ['Estudo', 320]]
  .map(([nome, v]) => ({ nome: nome as string, centavos: (v as number) * 100, quantos: 2 }))

it.each([[950, 560], [354, 430]])('jardim %ix%i: a área de cada canteiro acompanha o valor', (W, H) => {
  const S = plantar(cats, W, H, []), borda = moldura(W, H)
  for (let i = 0; i < 300; i++) crescer(S, W, H, borda)
  for (const s of S) expect(Math.abs(centroide(s.forma).area / s.alvo - 1)).toBeLessThan(0.08)
})

it('jardim aguenta uma categoria só, muitas e uma minúscula', () => {
  for (const lista of [cats.slice(0, 1), [...cats, ...cats.map(c => ({ ...c, nome: c.nome + '2' }))], [...cats, { nome: 'Bala', centavos: 1, quantos: 1 }]]) {
    const S = plantar(lista, 354, 430, []), borda = moldura(354, 430)
    for (let i = 0; i < 300; i++) crescer(S, 354, 430, borda)
    expect(S.every(s => Number.isFinite(s.x + s.y + s.peso))).toBe(true)
    expect(new Set(S.map(s => s.cor)).size).toBe(lista.length)
  }
})

it.each([[1330, 560], [1000, 420], [338, 606], [290, 606]])('cédula %ix%i: rosáceas dentro da nota e sem sobrepor', (W, H) => {
  const R = disporRosaceas(cats, W, H)
  expect(R).toHaveLength(5)
  R.forEach((a, i) => {
    expect(a.x - a.r).toBeGreaterThanOrEqual(0)
    expect(a.x + a.r).toBeLessThanOrEqual(W)
    expect(a.y - a.r).toBeGreaterThanOrEqual(0)
    expect(a.y + a.r).toBeLessThanOrEqual(H)
    R.slice(i + 1).forEach(b => expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(a.r + b.r))
  })
})
