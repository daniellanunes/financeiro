/** Maior valor aceito em um lançamento: R$ 999.999.999,99. As regras do banco usam o mesmo limite. */
export const MAX_CENTAVOS = 99_999_999_999

/** Lê um valor digitado no formato brasileiro. Devolve centavos ou null se não for um valor positivo. */
export function lerReais(texto: string): number | null {
  const t = texto.trim().replace(/^R\$\s*/, '')
  if (!/^(\d{1,3}(\.\d{3})+|\d+)(,\d{1,2})?$/.test(t)) return null
  const [inteiro = '', decimal = ''] = t.replaceAll('.', '').split(',')
  const centavos = Number(inteiro) * 100 + Number(decimal.padEnd(2, '0'))
  return centavos > 0 && centavos <= MAX_CENTAVOS ? centavos : null
}

export function formatarReais(centavos: number, comCentavos = true): string {
  const casas = comCentavos ? 2 : 0
  const valor = Math.abs(comCentavos ? centavos : Math.round(centavos / 100) * 100) / 100
  return (centavos < 0 ? '−' : '') + 'R$ ' + valor.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas })
}

/** Texto para preencher um campo de edição, sem o "R$". */
export const paraCampo = (centavos: number) => formatarReais(Math.abs(centavos)).replace('R$ ', '')

/** Saldo inicial: aceita vazio, zero e negativo. Devolve null se o texto não for um valor. */
export function lerSaldo(texto: string): number | null {
  const t = texto.trim().replace('−', '-')
  if (t === '' || /^-?0+(,0{1,2})?$/.test(t)) return 0
  const v = lerReais(t.replace(/^-\s*/, ''))
  return v === null ? null : t.startsWith('-') ? -v : v
}
