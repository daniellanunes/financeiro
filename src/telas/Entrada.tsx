import type { ReactNode } from 'react'
import { TEMAS } from '../dominio/tipos'
import { Poster } from '../temas/Poster'

export function Entrada({ verDemo, children }: { verDemo: () => void; children: ReactNode }) {
  return (
    <main className="entrada">
      <div className="porta">
        <p className="marca">Tostão</p>
        <h1>Seu dinheiro, desenhado.</h1>
        <p>Lance o que entra e o que sai. O mês vira uma peça única, na vida pessoal, no MEI e na empresa.</p>
        <button className="principal largo" onClick={verDemo}>Ver demonstração</button>
        {children}
      </div>
      <div className="vitrine">{TEMAS.map(t => <Poster key={t} tema={t} />)}</div>
    </main>
  )
}
