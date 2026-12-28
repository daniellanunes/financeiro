import type { ReactNode } from 'react'
import type { Lancamento } from '../dominio/tipos'
import { formatarReais } from '../dominio/dinheiro'
import { comSinal, diaDe, nomeDoMes } from '../dominio/resumo'

type Props = { itens: Lancamento[]; hoje: string; abrir: (l: Lancamento) => void; vazio: string; mostrarDia?: boolean; acao?: (l: Lancamento) => ReactNode }

function quando(l: Lancamento, hoje: string) {
  const dia = `dia ${diaDe(l.data)}${l.data.slice(0, 7) === hoje.slice(0, 7) ? '' : ` de ${nomeDoMes(l.data)}`}`
  if (l.pago) return dia
  return l.data < hoje ? `atrasado, venceu ${dia}` : l.data === hoje ? 'vence hoje' : `vence ${dia}`
}

export function Lista({ itens, hoje, abrir, vazio, mostrarDia = true, acao }: Props) {
  if (!itens.length) return <p className="suave vazio">{vazio}</p>
  return (
    <ul className="lista">
      {itens.map(l => (
        <li key={l.id}>
          <button className="linha-lanc" onClick={() => abrir(l)} aria-label={`Editar ${l.descricao}, ${formatarReais(comSinal(l))}`}>
            <b>{l.descricao}</b>
            <span className="valor">{l.tipo === 'entrada' ? '+ ' : ''}{formatarReais(comSinal(l))}</span>
            <small>{l.categoria}{mostrarDia ? `, ${quando(l, hoje)}` : l.pago ? '' : ', pendente'}</small>
          </button>
          {acao?.(l)}
        </li>
      ))}
    </ul>
  )
}

export function SemLancamentos({ novo }: { novo: () => void }) {
  return (
    <div className="comeco">
      <h2>Seu mês começa no primeiro lançamento</h2>
      <button className="principal" onClick={novo}>Lançar agora</button>
    </div>
  )
}
