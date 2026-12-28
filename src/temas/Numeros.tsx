import type { Resumo } from '../dominio/resumo'
import { formatarReais } from '../dominio/dinheiro'
import { diasNoMes } from '../dominio/resumo'

export const Saldo = ({ resumo }: { resumo: Resumo }) => (
  <div className="saldo"><p>Saldo de hoje</p><h1 data-testid="saldo">{formatarReais(resumo.saldo)}</h1></div>
)

export const Numeros = ({ resumo, hoje }: { resumo: Resumo; hoje: string }) => (
  <dl className="numeros">
    <div className="entrou"><dt>Entrou</dt><dd>{formatarReais(resumo.entrou)}</dd></div>
    <div className="saiu"><dt>Saiu</dt><dd>{formatarReais(resumo.saiu)}</dd></div>
    <div><dt>Previsto no dia {diasNoMes(hoje)}</dt><dd data-testid="previsto">{formatarReais(resumo.previsto)}</dd></div>
  </dl>
)
