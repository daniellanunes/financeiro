import { describe, expect, it } from 'vitest'
import type { Lancamento } from './tipos'
import { formatarReais, lerReais, lerSaldo } from './dinheiro'
import { hojeNoBrasil, resumir } from './resumo'
import { medirTeto } from './mei'

let n = 0
const l = (p: Partial<Lancamento>): Lancamento => ({
  id: String(n++), espaco: 'mei', descricao: 'x', categoria: 'Casa', centavos: 100, tipo: 'saida', data: '2026-12-10', pago: true, ...p,
})

describe('lerReais', () => {
  it.each([
    ['1.234,56', 123456], ['1234,5', 123450], ['45', 4500], ['R$ 0,01', 1], [' 10,00 ', 1000], ['1.000', 100000],
    ['', null], ['-5', null], ['0', null], ['abc', null], ['1,234', null], ['12.34', null], ['99999999999999', null],
  ])('%s vira %s', (texto, esperado) => expect(lerReais(texto)).toBe(esperado))
})

it('formatarReais mostra sinal, milhar e centavos', () => {
  expect(formatarReais(123456)).toBe('R$ 1.234,56')
  expect(formatarReais(-5)).toBe('−R$ 0,05')
})

describe('resumir', () => {
  const base = [
    l({ tipo: 'entrada', centavos: 50000 }),
    l({ centavos: 20000 }),
    l({ centavos: 10000, data: '2026-11-20', pago: false }),
    l({ centavos: 99900, data: '2027-01-01', pago: false }),
  ]
  it('conta pagos no saldo e atrasados no previsto, sem janeiro', () => {
    const r = resumir(base, 100000, '2026-12-28')
    expect(r.saldo).toBe(130000)
    expect(r.previsto).toBe(120000)
    expect(r.entrou).toBe(50000)
    expect(r.saiu).toBe(20000)
  })
  it('mês anterior pesa no saldo, mas não em entrou e saiu', () => {
    const r = resumir([l({ data: '2026-11-30', centavos: 700 })], 1000, '2026-12-01')
    expect(r).toMatchObject({ saldo: 300, saiu: 0 })
  })
  it('pago com data futura só entra no previsto', () => {
    const r = resumir([l({ data: '2026-12-31', centavos: 700 })], 1000, '2026-12-28')
    expect(r).toMatchObject({ saldo: 1000, previsto: 300, saiu: 0 })
  })
  it('pendentes: atrasados e do mês, em ordem de data', () => {
    const r = resumir([...base, l({ data: '2026-12-30', pago: false })], 0, '2026-12-28')
    expect(r.pendentes.map(p => p.data)).toEqual(['2026-11-20', '2026-12-30'])
  })
  it('categorias somam saídas pagas do mês, da maior para a menor', () => {
    const r = resumir([l({ centavos: 100 }), l({ centavos: 100 }), l({ categoria: 'Lazer', centavos: 500 })], 0, '2026-12-28')
    expect(r.categorias).toEqual([{ nome: 'Lazer', centavos: 500, quantos: 1 }, { nome: 'Casa', centavos: 200, quantos: 2 }])
  })
})

it('hojeNoBrasil não troca o dia pelo fuso', () => {
  expect(hojeNoBrasil(new Date('2027-01-01T02:30:00Z'))).toBe('2026-12-31')
  expect(hojeNoBrasil(new Date('2027-01-01T03:30:00Z'))).toBe('2027-01-01')
})

describe('medirTeto', () => {
  it.each([[6399000, 'ok'], [6480000, 'atencao'], [8100000, 'atencao'], [8100001, 'acima'], [9720000, 'acima'], [9801000, 'excesso']])(
    '%i em 2026 resulta em %s', (centavos, nivel) =>
      expect(medirTeto([l({ tipo: 'entrada', centavos })], 2026).nivel).toBe(nivel))
  it('usa o teto do ano e ignora outros anos, pendentes e saídas', () => {
    const t = medirTeto([
      l({ tipo: 'entrada', centavos: 1100000, data: '2027-02-01' }),
      l({ tipo: 'entrada', centavos: 5, data: '2026-02-01' }),
      l({ tipo: 'entrada', centavos: 5, data: '2027-02-01', pago: false }),
      l({ centavos: 5, data: '2027-02-01' }),
    ], 2027)
    expect(t).toMatchObject({ usado: 1100000, teto: 11000000, percentual: 10 })
  })
  it('2028 em diante usa R$ 140 mil', () => expect(medirTeto([], 2029).teto).toBe(14000000))
})

it.each([['', 0], ['0', 0], ['0,00', 0], ['-1.200,50', -120050], ['300', 30000], ['x', null], ['--5', null]])(
  'lerSaldo: %s vira %s', (t, v) => expect(lerSaldo(t)).toBe(v))

it('conta já paga com data futura não entra em "a pagar", mas entra no previsto', () => {
  const r = resumir([l({ data: '2026-12-30', pago: true }), l({ data: '2026-12-30', pago: false, centavos: 40 })], 1000, '2026-12-28')
  expect([r.aPagar, r.saldo, r.previsto]).toEqual([40, 1000, 860])
})
