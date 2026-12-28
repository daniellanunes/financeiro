import type { Lancamento } from './tipos'

/** LC 238/2026. O teto de 2028 depende do orçamento federal: confirmar antes da virada do ano. */
const TETOS: [ano: number, centavos: number][] = [[2028, 14_000_000], [2027, 11_000_000], [0, 8_100_000]]
export const tetoDoAno = (ano: number) => TETOS.find(([a]) => ano >= a)![1]

export type Teto = { usado: number; teto: number; percentual: number; nivel: 'ok' | 'atencao' | 'acima' | 'excesso' }

/** Estimativa: soma as entradas pagas do ano. */
export function medirTeto(lancamentos: Lancamento[], ano: number): Teto {
  const teto = tetoDoAno(ano)
  const usado = lancamentos
    .filter(l => l.tipo === 'entrada' && l.pago && l.data.startsWith(`${ano}-`))
    .reduce((t, l) => t + l.centavos, 0)
  const nivel = usado > teto * 1.2 ? 'excesso' : usado > teto ? 'acima' : usado >= teto * 0.8 ? 'atencao' : 'ok'
  return { usado, teto, percentual: Math.floor((usado / teto) * 100), nivel }
}
