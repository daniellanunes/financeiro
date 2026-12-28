import type { Lancamento, Perfil, TipoEspaco } from '../dominio/tipos'
import type { Repositorio } from './repositorio'

/** Data fixa: a demonstração fica igual em qualquer dia, bom para gravar vídeos. */
export const HOJE_DEMO = '2026-12-28'

type Linha = [dia: number, descricao: string, categoria: string, reais: number, pago?: 0]
// Nomes e valores fictícios.
const LINHAS: Record<TipoEspaco, Linha[]> = {
  pessoal: [
    [1, 'Aluguel', 'Casa', -1650], [2, 'Mercado do bairro', 'Mercado', -386.4], [4, 'Farmácia', 'Saúde', -87.9], [5, 'Salário', 'Salário', 6200],
    [6, 'Cinema', 'Lazer', -72], [8, 'Internet', 'Casa', -119.9], [9, 'Combustível', 'Transporte', -210], [11, 'Feira', 'Mercado', -143.5],
    [12, 'Jantar', 'Lazer', -168], [14, 'Aula de inglês', 'Estudo', -320], [16, 'Mercado do bairro', 'Mercado', -412.8], [18, '13º salário', 'Salário', 2480],
    [19, 'Presentes de Natal', 'Presentes', -735], [20, 'Oficina', 'Transporte', -380], [22, 'Dentista', 'Saúde', -260], [23, 'Ceia de Natal', 'Mercado', -468.2],
    [26, 'Praia', 'Lazer', -194], [27, 'Feira', 'Mercado', -98.6], [29, 'Energia', 'Casa', -184.3, 0], [30, 'Trabalho extra', 'Extra', 550, 0], [31, 'Réveillon', 'Lazer', -280, 0],
  ],
  mei: [
    [1, 'Material de corte', 'Material', -420], [2, 'Clientes da semana', 'Vendas', 1180], [5, 'Aluguel da cadeira', 'Espaço', -800], [7, 'Anúncio local', 'Divulgação', -150],
    [9, 'Clientes da semana', 'Vendas', 1345], [11, 'Produtos', 'Material', -367], [13, 'Manutenção', 'Equipamento', -220], [16, 'Clientes da semana', 'Vendas', 1560],
    [18, 'DAS de novembro', 'Impostos', -86.05], [21, 'Tesoura nova', 'Equipamento', -489], [23, 'Clientes de Natal', 'Vendas', 2120], [26, 'Retirada', 'Retirada', -1500],
    [30, 'Pacote de noiva', 'Vendas', 680, 0], [31, 'Produtos', 'Material', -290, 0],
  ],
  empresa: [
    [1, 'Aluguel da sede', 'Estrutura', -6800], [3, 'Contrato Aurora', 'Vendas', 14500], [4, 'Fornecedor de papel', 'Insumos', -5120], [5, 'Salários', 'Equipe', -18600],
    [8, 'Licenças', 'Sistemas', -940], [10, 'Contrato Vértice', 'Vendas', 9800], [12, 'Campanha', 'Marketing', -2400], [15, 'Tributos', 'Impostos', -3860],
    [17, 'Contrato Litoral', 'Vendas', 17200], [20, '13º da equipe', 'Equipe', -9300], [22, 'Frete', 'Logística', -1780], [24, 'Insumos', 'Insumos', -2640],
    [29, 'Contrato Horizonte', 'Vendas', 8900, 0], [30, 'Energia e internet', 'Estrutura', -1260, 0], [31, 'Bônus', 'Equipe', -3100, 0],
  ],
}

function lancamentosIniciais(): Lancamento[] {
  const saida: Lancamento[] = []
  for (const espaco of ['pessoal', 'mei', 'empresa'] as const) {
    LINHAS[espaco].forEach(([dia, descricao, categoria, reais, pago], i) =>
      saida.push({
        id: `demo-${espaco}-${i}`, espaco, descricao, categoria, centavos: Math.round(Math.abs(reais) * 100), tipo: reais > 0 ? 'entrada' : 'saida',
        data: `2026-12-${String(dia).padStart(2, '0')}`, pago: pago !== 0,
      }))
  }
  // Meses anteriores do MEI: entram no teto do ano e se anulam no saldo.
  for (let m = 1; m <= 11; m++) {
    const comum = { espaco: 'mei' as const, centavos: 520_000 + ((m * 37) % 11) * 1_000, data: `2026-${String(m).padStart(2, '0')}-20`, pago: true }
    saida.push({ ...comum, id: `demo-mei-v${m}`, descricao: 'Vendas do mês', categoria: 'Vendas', tipo: 'entrada' })
    saida.push({ ...comum, id: `demo-mei-c${m}`, descricao: 'Custos e retirada', categoria: 'Retirada', tipo: 'saida' })
  }
  return saida
}

/** Tudo em memória: recarregar a página devolve os dados originais. */
export function criarDemonstracao(tema: Perfil['tema'], aoTrocarTema: (t: Perfil['tema']) => void): Repositorio {
  let dados = lancamentosIniciais()
  let perfil: Perfil = { nome: 'Visitante', tema, saldos: { pessoal: 184_250, mei: 312_000, empresa: 4_218_000 } }
  const ouvintes = new Set<() => void>()
  const avisar = () => ouvintes.forEach(f => f())
  const assinar = (f: () => void) => {
    ouvintes.add(f)
    f()
    return () => void ouvintes.delete(f)
  }
  return {
    observar: (espaco, aoMudar) => assinar(() => aoMudar(dados.filter(l => l.espaco === espaco))),
    async salvar(l) {
      dados = dados.some(x => x.id === l.id) ? dados.map(x => (x.id === l.id ? l : x)) : [...dados, l]
      avisar()
    },
    async excluir(id) {
      dados = dados.filter(l => l.id !== id)
      avisar()
    },
    observarPerfil: aoMudar => assinar(() => aoMudar(perfil)),
    async salvarPerfil(p) {
      perfil = p
      aoTrocarTema(p.tema)
      avisar()
    },
    exportar: async () => dados,
  }
}
