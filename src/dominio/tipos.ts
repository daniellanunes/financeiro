export const ESPACOS = ['pessoal', 'mei', 'empresa'] as const
export type TipoEspaco = (typeof ESPACOS)[number]

export const TEMAS = ['cedula', 'azulejo', 'jardim'] as const
export type Tema = (typeof TEMAS)[number]

export type Lancamento = {
  id: string
  espaco: TipoEspaco
  descricao: string
  categoria: string
  /** Sempre um inteiro positivo. O sinal vem de `tipo`. */
  centavos: number
  tipo: 'entrada' | 'saida'
  /** AAAA-MM-DD */
  data: string
  pago: boolean
}

export type Perfil = {
  nome: string
  tema: Tema | null
  /** Saldo inicial de cada espaço, em centavos. */
  saldos: Record<TipoEspaco, number>
}

export const PERFIL_VAZIO: Perfil = { nome: '', tema: null, saldos: { pessoal: 0, mei: 0, empresa: 0 } }

export const NOME_ESPACO: Record<TipoEspaco, string> = { pessoal: 'Pessoal', mei: 'MEI', empresa: 'Empresa' }
export const NOME_TEMA: Record<Tema, string> = { cedula: 'Cédula', azulejo: 'Azulejo', jardim: 'Jardim' }

export const CATEGORIAS: Record<TipoEspaco, Record<Lancamento['tipo'], string[]>> = {
  pessoal: {
    entrada: ['Salário', 'Extra', 'Outros'],
    saida: ['Casa', 'Mercado', 'Transporte', 'Lazer', 'Saúde', 'Estudo', 'Presentes', 'Outros'],
  },
  mei: {
    entrada: ['Vendas', 'Serviços', 'Outros'],
    saida: ['Material', 'Espaço', 'Equipamento', 'Divulgação', 'Impostos', 'Retirada', 'Outros'],
  },
  empresa: {
    entrada: ['Vendas', 'Serviços', 'Outros'],
    saida: ['Equipe', 'Estrutura', 'Insumos', 'Marketing', 'Impostos', 'Logística', 'Sistemas', 'Outros'],
  },
}
