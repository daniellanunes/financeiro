import type { Lancamento, TipoEspaco } from '../dominio/tipos'
import type { Resumo } from '../dominio/resumo'
import { formatarReais } from '../dominio/dinheiro'
import { medirTeto } from '../dominio/mei'

const AVISO = {
  ok: null,
  atencao: 'Você já passou de 80% do teto. Acompanhe de perto.',
  acima: 'Você passou do teto. Fale com um contador sobre o desenquadramento.',
  excesso: 'Você passou do teto em mais de 20%. Procure um contador agora.',
}

export function Extras({ espaco, lancamentos, resumo, hoje }: { espaco: TipoEspaco; lancamentos: Lancamento[]; resumo: Resumo; hoje: string }) {
  if (espaco === 'mei') {
    const ano = Number(hoje.slice(0, 4))
    const t = medirTeto(lancamentos, ano)
    return (
      <section className="teto">
        <h2>Teto do MEI em {ano}</h2>
        <div className="barra" role="meter" aria-label="Teto usado" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, t.percentual)} aria-valuetext={`${t.percentual}%`}>
          <i style={{ width: `${Math.min(100, t.percentual)}%` }} />
        </div>
        <p>{t.percentual}% usado. {t.usado <= t.teto ? <>Ainda cabem <b>{formatarReais(t.teto - t.usado)}</b>.</> : <>Passou <b>{formatarReais(t.usado - t.teto)}</b>.</>}</p>
        {AVISO[t.nivel] && <p className="alerta">{AVISO[t.nivel]}</p>}
        <p className="suave miudo">Estimativa pelas entradas pagas, para o ano inteiro. No ano de abertura, o teto é proporcional aos meses. Não substitui um contador.</p>
      </section>
    )
  }
  if (espaco === 'empresa') {
    return (
      <section className="empresa">
        <h2>Contas da empresa</h2>
        <dl>
          <div><dt>A receber</dt><dd>{formatarReais(resumo.aReceber)}</dd></div>
          <div><dt>A pagar</dt><dd>{formatarReais(resumo.aPagar)}</dd></div>
          <div><dt>Resultado do mês</dt><dd>{formatarReais(resumo.entrou - resumo.saiu)}</dd></div>
        </dl>
      </section>
    )
  }
  return null
}
