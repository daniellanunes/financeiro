import { NOME_TEMA, TEMAS, type Tema } from '../dominio/tipos'
import { Poster } from '../temas/Poster'

const FRASE: Record<Tema, string> = {
  cedula: 'Seus gastos viram desenhos de papel-moeda.',
  azulejo: 'Cada dia do mês é uma peça do mural.',
  jardim: 'Cada categoria cresce conforme o gasto.',
}
type Escolher = (t: Tema, origem: { x: number; y: number }) => void

export function OpcoesDeTema({ atual, escolher }: { atual?: Tema | null; escolher: Escolher }) {
  return (
    <div className="opcoes" role="group" aria-label="Tema">
      {TEMAS.map(t => (
        <button key={t} aria-pressed={t === atual} onClick={e => { const r = e.currentTarget.getBoundingClientRect(); escolher(t, { x: r.x + r.width / 2, y: r.y + r.height / 2 }) }}>
          <Poster tema={t} />
          <b>{NOME_TEMA[t]}</b>
          <span>{FRASE[t]}</span>
        </button>
      ))}
    </div>
  )
}

export function EscolhaTema({ escolher }: { escolher: Escolher }) {
  return (
    <main className="moldura escolha">
      <h1>Escolha o seu Tostão</h1>
      <p>Os números são os mesmos. Você pode trocar quando quiser.</p>
      <OpcoesDeTema escolher={escolher} />
    </main>
  )
}
