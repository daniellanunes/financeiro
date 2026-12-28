import type { Tema } from '../dominio/tipos'
import { Peca, type Motivo } from './Azulejo'
import { RosaceaSvg } from './Cedula'
import { Canteiros } from './Jardim'

const MURAL: Motivo[] = [
  [0, 1, 0], [1, 0, 0], [0, 0.2, 0], [0, 0.04, 0], [0, 0.5, 0], [0, 0.2, 1], [1, 0, 0], [0, 0, 0], [0, 0.2, 0], [0, 0.9, 0], [0, 0.05, 0], [1, 0, 1],
  [0, 0.2, 0], [0, 0.04, 0], [1, 0, 0], [0, 0.6, 0], [0, 0, 0], [0, 0.2, 0], [0, 0.7, 0], [1, 0, 0], [0, 0.2, 0], [0, 0.03, 0], [0, 0.3, 1], [0, 0.8, 0],
].map(([e, s, p]) => ({ entrada: !!e, saida: s!, pendente: !!p }))

const CANTEIROS = [['Casa', 34], ['Mercado', 27], ['Lazer', 14], ['Saúde', 11], ['Estudo', 9]].map(([nome, v]) => ({ nome: nome as string, centavos: (v as number) * 10_000, quantos: 1 }))

/** Amostra de cada tema, usada na entrada e na escolha. */
export function Poster({ tema }: { tema: Tema }) {
  return (
    <div className={`poster ${tema}`} data-espaco="pessoal" aria-hidden="true">
      {tema === 'cedula' && <><RosaceaSvg className="r1" petalas={13} cor="var(--l1)" voltas={44} /><RosaceaSvg className="r2" petalas={9} cor="var(--l2)" voltas={24} /><RosaceaSvg className="r3" petalas={8} cor="var(--l3)" voltas={24} /></>}
      {tema === 'azulejo' && <div className="mini-mural">{MURAL.map((m, i) => <Peca key={i} dia={i + 3} motivo={m} />)}</div>}
      {tema === 'jardim' && <Canteiros categorias={CANTEIROS} chave="poster" />}
    </div>
  )
}
