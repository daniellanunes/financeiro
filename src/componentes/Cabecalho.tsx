import { ESPACOS, NOME_ESPACO, NOME_TEMA, TEMAS, type Tema, type TipoEspaco } from '../dominio/tipos'
import type { Rota } from '../rota'

type Props = {
  espaco: TipoEspaco
  trocarEspaco: (e: TipoEspaco) => void
  tema: Tema
  trocarTema: (t: Tema, origem: { x: number; y: number }) => void
  rota: Rota
  lancar: () => void
  demo: boolean
}

const MARCAS: Record<Tema, React.ReactNode> = {
  cedula: <><rect width="24" height="24" fill="#fbe9e3" /><g fill="none" stroke="#b3123f" strokeWidth="1.1">{[0, 30, 60, 90, 120, 150].map(a => <ellipse key={a} cx="12" cy="12" rx="9" ry="3.6" transform={`rotate(${a} 12 12)`} />)}</g></>,
  azulejo: <><rect width="24" height="24" fill="#1440d2" /><path d="M0 0H24A24 24 0 0 1 0 24Z" fill="#fff" /><path d="M0 0H15A15 15 0 0 1 0 15Z" fill="#1440d2" /><path d="M0 0H7A7 7 0 0 1 0 7Z" fill="#ffc21a" /></>,
  jardim: <><rect width="24" height="24" fill="#0d4a38" /><path d="M3 5Q3 3 6 3H11Q13 3 12 6L10 12Q9 14 6 13L4 12Q3 11 3 9Z" fill="#ffb51f" /><path d="M15 3H19Q21 3 21 6V15Q21 17 19 16L13 13Q12 12 13 10Z" fill="#f0508a" /><path d="M4 16Q9 16 12 15L18 18Q20 20 17 21H6Q3 21 3 18Z" fill="#86bf3c" /></>,
}

export function Cabecalho({ espaco, trocarEspaco, tema, trocarTema, rota, lancar, demo }: Props) {
  return (
    <header className="cab">
      <a className="marca" href="#/">Tostão{demo && <small>demonstração</small>}</a>
      <div className="espacos" role="group" aria-label="Espaço">
        {ESPACOS.map(e => <button key={e} aria-pressed={e === espaco} onClick={() => trocarEspaco(e)}>{NOME_ESPACO[e]}</button>)}
      </div>
      <div className="temas" role="group" aria-label="Tema">
        {TEMAS.map(t => (
          <button key={t} aria-pressed={t === tema} aria-label={`Tema ${NOME_TEMA[t]}`} title={NOME_TEMA[t]}
            onClick={e => { const r = e.currentTarget.getBoundingClientRect(); trocarTema(t, { x: r.x + r.width / 2, y: r.y + r.height / 2 }) }}>
            <svg viewBox="0 0 24 24" aria-hidden="true">{MARCAS[t]}</svg>
          </button>
        ))}
      </div>
      <nav aria-label="Principal">
        <a href="#/" aria-current={rota === '' ? 'page' : undefined}>Início</a>
        <a href="#/lancamentos" aria-current={rota === 'lancamentos' ? 'page' : undefined}>Lançamentos</a>
        <a href="#/ajustes" aria-current={rota === 'ajustes' ? 'page' : undefined}>Ajustes</a>
        <button className="principal" onClick={lancar}>Lançar</button>
      </nav>
    </header>
  )
}
