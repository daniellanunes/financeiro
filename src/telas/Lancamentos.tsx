import { useState, type ReactNode } from 'react'
import { Lista } from '../componentes/Lista'
import { nomeDoMes } from '../dominio/resumo'
import type { Lancamento } from '../dominio/tipos'

type Props = { cabecalho: ReactNode; lancamentos: Lancamento[]; hoje: string; abrir: (l: Lancamento) => void; pagar: (l: Lancamento) => void }

function somarMes(mes: string, n: number) {
  const d = new Date(Date.UTC(Number(mes.slice(0, 4)), Number(mes.slice(5, 7)) - 1 + n, 1))
  return d.toISOString().slice(0, 7)
}

export function Lancamentos({ cabecalho, lancamentos, hoje, abrir, pagar }: Props) {
  const [mes, setMes] = useState(hoje.slice(0, 7))
  const itens = lancamentos.filter(l => l.data.startsWith(mes)).sort((a, b) => b.data.localeCompare(a.data))
  return (
    <div className="moldura">
      {cabecalho}
      <section className="folha">
        <div className="titulo-mes">
          <h1 aria-live="polite">{nomeDoMes(mes)} de {mes.slice(0, 4)}</h1>
          <button className="secundario" aria-label="Mês anterior" onClick={() => setMes(somarMes(mes, -1))}>Anterior</button>
          <button className="secundario" aria-label="Próximo mês" onClick={() => setMes(somarMes(mes, 1))}>Próximo</button>
        </div>
        <Lista itens={itens} hoje={hoje} abrir={abrir} vazio="Nenhum lançamento neste mês."
          acao={l => !l.pago && <button className="secundario pequeno" onClick={() => pagar(l)} aria-label={`Marcar ${l.descricao} como ${l.tipo === 'saida' ? 'pago' : 'recebido'}`}>{l.tipo === 'saida' ? 'Pagar' : 'Receber'}</button>} />
      </section>
    </div>
  )
}
