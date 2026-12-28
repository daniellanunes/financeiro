import { useState } from 'react'
import { Lista, SemLancamentos } from '../componentes/Lista'
import { formatarReais } from '../dominio/dinheiro'
import { diaDe, diasNoMes, nomeDoMes, primeiroDiaDaSemana } from '../dominio/resumo'
import { Numeros, Saldo } from './Numeros'
import type { PropsInicio } from './tipos'

export type Motivo = { entrada: boolean; saida: number; pendente: boolean }

const quarto = (r: number) => `M0 0H${r}A${r} ${r} 0 0 1 0 ${r}Z`

/** `saida` vai de 0 a 1, em relação ao maior dia de gasto. */
export function Peca({ dia, motivo }: { dia: number; motivo: Motivo }) {
  const giro = ((dia * 7 + (dia >> 2)) % 4) * 90
  const n = Math.sqrt(motivo.saida)
  let fundo = 'var(--campo)'
  let desenho = null
  if (motivo.pendente) {
    fundo = motivo.entrada ? '#ffe9a8' : '#fff'
    desenho = <path d="M0 97A97 97 0 0 0 97 0M0 66A66 66 0 0 0 66 0M0 35A35 35 0 0 0 35 0" fill="none" stroke="var(--azul)" strokeWidth="5" />
  } else if (motivo.entrada) {
    fundo = 'var(--sol)'
    desenho = <><path d="M0 100A50 50 0 0 1 100 100Z" fill="var(--azul)" /><path d="M0 0A50 50 0 0 0 100 0Z" fill="#fff" /></>
  } else if (n > 0.55) {
    fundo = 'var(--azul)'
    desenho = <><path d={quarto(100)} fill="#fff" /><path d={quarto(66)} fill="var(--azul)" /><path d={quarto(33)} fill="var(--sol)" /></>
  } else if (n > 0.3) {
    fundo = 'var(--ceu)'
    desenho = <><path d={quarto(100)} fill="var(--azul)" /><path d={quarto(50)} fill="#fff" /></>
  } else if (n > 0) {
    fundo = '#dbe7ff'
    desenho = <path d={quarto(62)} fill="var(--azul)" />
  }
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <rect width="100" height="100" fill={fundo} />
      <g transform={`rotate(${giro} 50 50)`}>{desenho}</g>
    </svg>
  )
}

export function Azulejo({ cabecalho, resumo, hoje, espaco, extras, abrir, novo }: PropsInicio) {
  const dias = diasNoMes(hoje), recuo = primeiroDiaDaSemana(hoje), linhas = Math.ceil((dias + recuo) / 7)
  const doDia = (d: number) => resumo.doMes.filter(l => diaDe(l.data) === d)
  const saidas = Array.from({ length: dias }, (_, i) => doDia(i + 1).filter(l => l.tipo === 'saida').reduce((t, l) => t + l.centavos, 0))
  const maior = Math.max(...saidas, 1)
  const ultimoComMovimento = resumo.doMes.filter(l => l.data <= hoje).at(-1)
  const [escolha, setEscolha] = useState<{ mes: string; dia: number } | null>(null)
  const chave = `${espaco}${hoje.slice(0, 7)}`
  const dia = escolha?.mes === chave ? escolha.dia : ultimoComMovimento ? diaDe(ultimoComMovimento.data) : diaDe(hoje)

  return (
    <div className="mural">
      <div className="lado">
        {cabecalho}
        <Saldo resumo={resumo} />
        <Numeros resumo={resumo} hoje={hoje} />
        {extras}
        <section className="dia" aria-live="polite">
          {resumo.doMes.length ? (
            <><h2>{dia} de {nomeDoMes(hoje)}</h2><Lista itens={doDia(dia)} hoje={hoje} abrir={abrir} mostrarDia={false} vazio="Nada neste dia. Toque em outra peça do mural." /></>
          ) : <SemLancamentos novo={novo} />}
        </section>
      </div>
      <div className="painel">
        <div className="grade" key={chave} style={{ aspectRatio: `7 / ${linhas}` }} role="group" aria-label={`Dias de ${nomeDoMes(hoje)}`}>
          {Array.from({ length: linhas * 7 }, (_, i) => {
            const d = i - recuo + 1
            const estilo = { '--i': i } as React.CSSProperties
            if (d < 1 || d > dias) return <div key={i} className="peca fora" style={estilo} aria-hidden="true"><svg viewBox="0 0 1 1" preserveAspectRatio="none"><rect width="1" height="1" fill="var(--azul)" /></svg></div>
            const itens = doDia(d)
            return (
              <button key={i} className={`peca${d === diaDe(hoje) ? ' hoje' : ''}`} style={estilo} aria-pressed={d === dia} onClick={() => setEscolha({ mes: chave, dia: d })}
                aria-label={`Dia ${d}${d === diaDe(hoje) ? ', hoje' : ''}, ${itens.length} ${itens.length === 1 ? 'lançamento' : 'lançamentos'}`}>
                <Peca dia={d} motivo={{ entrada: itens.some(l => l.tipo === 'entrada'), saida: saidas[d - 1]! / maior, pendente: itens.some(l => !l.pago || l.data > hoje) }} />
                <span>{d}</span>
              </button>
            )
          })}
        </div>
        <div className="abaixo">
          <section><h2>Até o fim do mês</h2><Lista itens={resumo.pendentes} hoje={hoje} abrir={abrir} vazio="Nada pendente." /></section>
          <section><h2>Para onde foi</h2>
            {resumo.categorias.length ? <ul className="lista valores">{resumo.categorias.map(c => <li key={c.nome}><b>{c.nome}</b><span className="valor">{formatarReais(c.centavos)}</span></li>)}</ul> : <p className="suave vazio">Nenhum gasto neste mês.</p>}
          </section>
        </div>
      </div>
    </div>
  )
}
