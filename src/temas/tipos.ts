import type { ReactNode } from 'react'
import type { Lancamento, TipoEspaco } from '../dominio/tipos'
import type { Resumo } from '../dominio/resumo'

export type PropsInicio = {
  cabecalho: ReactNode
  resumo: Resumo
  hoje: string
  espaco: TipoEspaco
  /** Teto do MEI ou totais da empresa. */
  extras: ReactNode
  abrir: (l: Lancamento) => void
  novo: () => void
}
