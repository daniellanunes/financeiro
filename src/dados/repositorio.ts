import type { Lancamento, Perfil, TipoEspaco } from '../dominio/tipos'

type Parar = () => void

export interface Repositorio {
  observar(espaco: TipoEspaco, aoMudar: (l: Lancamento[]) => void, aoErrar: (e: unknown) => void): Parar
  salvar(l: Lancamento): Promise<void>
  excluir(id: string): Promise<void>
  observarPerfil(aoMudar: (p: Perfil) => void, aoErrar: (e: unknown) => void): Parar
  salvarPerfil(p: Perfil): Promise<void>
  /** Todos os lançamentos, de todos os espaços. */
  exportar(): Promise<Lancamento[]>
}
