import type { Lancamento } from './tipos'

export type Categoria = { nome: string; centavos: number; quantos: number }
export type Resumo = {
  saldo: number
  previsto: number
  entrou: number
  saiu: number
  aReceber: number
  aPagar: number
  doMes: Lancamento[]
  pendentes: Lancamento[]
  categorias: Categoria[]
}

const formatoDia = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' })
export const hojeNoBrasil = (agora = new Date()) => formatoDia.format(agora)

export const comSinal = (l: Lancamento) => (l.tipo === 'entrada' ? l.centavos : -l.centavos)
const somar = (ls: Lancamento[]) => ls.reduce((t, l) => t + comSinal(l), 0)

/** Datas em AAAA-MM-DD podem ser comparadas como texto. */
export function resumir(lancamentos: Lancamento[], saldoInicial: number, hoje: string): Resumo {
  const mes = hoje.slice(0, 7)
  const realizado = (l: Lancamento) => l.pago && l.data <= hoje
  const ateFimDoMes = lancamentos.filter(l => l.data.slice(0, 7) <= mes).sort((a, b) => a.data.localeCompare(b.data))
  const feitos = ateFimDoMes.filter(realizado)
  const pendentes = ateFimDoMes.filter(l => !realizado(l))
  const doMes = ateFimDoMes.filter(l => l.data.startsWith(mes))
  const feitosDoMes = doMes.filter(realizado)

  const porCategoria = new Map<string, Categoria>()
  for (const l of feitosDoMes) {
    if (l.tipo !== 'saida') continue
    const c = porCategoria.get(l.categoria) ?? { nome: l.categoria, centavos: 0, quantos: 0 }
    porCategoria.set(l.categoria, { ...c, centavos: c.centavos + l.centavos, quantos: c.quantos + 1 })
  }

  const saldo = saldoInicial + somar(feitos)
  return {
    saldo,
    previsto: saldo + somar(pendentes),
    entrou: somar(feitosDoMes.filter(l => l.tipo === 'entrada')),
    saiu: -somar(feitosDoMes.filter(l => l.tipo === 'saida')) || 0,
    aReceber: somar(pendentes.filter(l => !l.pago && l.tipo === 'entrada')),
    aPagar: -somar(pendentes.filter(l => !l.pago && l.tipo === 'saida')) || 0,
    doMes,
    pendentes,
    categorias: [...porCategoria.values()].sort((a, b) => b.centavos - a.centavos),
  }
}

export const NOMES_MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
export const diaDe = (data: string) => Number(data.slice(8))
export const nomeDoMes = (data: string) => NOMES_MES[Number(data.slice(5, 7)) - 1] ?? ''
export const diasNoMes = (data: string) => new Date(Date.UTC(Number(data.slice(0, 4)), Number(data.slice(5, 7)), 0)).getUTCDate()
/** 0 = domingo */
export const primeiroDiaDaSemana = (data: string) => new Date(`${data.slice(0, 7)}-01T00:00:00Z`).getUTCDay()
