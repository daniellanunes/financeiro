import { useEffect, useRef, useState } from 'react'
import { CATEGORIAS, type Lancamento, type TipoEspaco } from '../dominio/tipos'
import { lerReais, paraCampo } from '../dominio/dinheiro'

type Props = { espaco: TipoEspaco; hoje: string; atual: Lancamento | null; salvar: (l: Lancamento) => void; excluir: (id: string) => void; fechar: () => void }

export function FormLancamento({ espaco, hoje, atual, salvar, excluir, fechar }: Props) {
  const caixa = useRef<HTMLDialogElement>(null)
  const campoValor = useRef<HTMLInputElement>(null)
  const [valor, setValor] = useState(atual ? paraCampo(atual.centavos) : '')
  const [descricao, setDescricao] = useState(atual?.descricao ?? '')
  const [tipo, setTipo] = useState<Lancamento['tipo']>(atual?.tipo ?? 'saida')
  const [categoria, setCategoria] = useState(atual?.categoria ?? CATEGORIAS[espaco].saida[0]!)
  const [data, setData] = useState(atual?.data ?? hoje)
  const [pago, setPago] = useState(atual?.pago ?? true)
  const [erro, setErro] = useState('')
  const [confirmando, setConfirmando] = useState(false)

  useEffect(() => {
    const d = caixa.current!
    if (!d.open) d.showModal()
    campoValor.current?.focus()
    return () => d.close()
  }, [])

  const opcoes = CATEGORIAS[espaco][tipo]
  const categorias = opcoes.includes(categoria) ? opcoes : [categoria, ...opcoes]
  const trocarTipo = (t: Lancamento['tipo']) => {
    setTipo(t)
    setCategoria(t === atual?.tipo ? atual.categoria : CATEGORIAS[espaco][t][0]!)
  }
  const enviar = (e: React.FormEvent) => {
    e.preventDefault()
    const centavos = lerReais(valor)
    if (!centavos) {
      setErro('Digite um valor como 45,90.')
      campoValor.current?.focus()
      return
    }
    if (!/^20\d{2}-\d{2}-\d{2}$/.test(data)) return setErro('Escolha uma data entre 2000 e 2099.')
    salvar({ id: atual?.id ?? crypto.randomUUID(), espaco, descricao: descricao.trim() || categoria, categoria, centavos, tipo, data, pago })
    fechar()
  }

  return (
    <dialog ref={caixa} aria-labelledby="titulo-form" onCancel={e => { e.preventDefault(); fechar() }} onClick={e => e.target === caixa.current && fechar()}>
      <form onSubmit={enviar} noValidate>
        <h2 id="titulo-form">{atual ? 'Editar lançamento' : 'Novo lançamento'}</h2>
        <div className="tipos" role="radiogroup" aria-label="Tipo">
          {(['saida', 'entrada'] as const).map(t => (
            <label key={t}><input type="radio" name="tipo" checked={tipo === t} onChange={() => trocarTipo(t)} /><span>{t === 'saida' ? 'Saída' : 'Entrada'}</span></label>
          ))}
        </div>
        <label>Valor em reais
          <input ref={campoValor} className="grande" inputMode="decimal" placeholder="0,00" autoComplete="off" value={valor} aria-invalid={!!erro} aria-describedby="erro-form" onChange={e => { setValor(e.target.value); setErro('') }} />
        </label>
        <label>Descrição<input maxLength={60} autoComplete="off" value={descricao} onChange={e => setDescricao(e.target.value)} /></label>
        <div className="dupla">
          <label>Categoria<select value={categoria} onChange={e => setCategoria(e.target.value)}>{categorias.map(c => <option key={c}>{c}</option>)}</select></label>
          <label>Data<input type="date" min="2000-01-01" max="2099-12-31" value={data} onChange={e => { setData(e.target.value); setErro('') }} onBlur={() => data > hoje && setPago(false)} /></label>
        </div>
        <label className="marcar"><input type="checkbox" checked={pago} onChange={e => setPago(e.target.checked)} />{tipo === 'saida' ? 'Já foi pago' : 'Já foi recebido'}</label>
        <p className="erro" id="erro-form" role="alert">{erro}</p>
        <div className="acoes">
          {atual && (confirmando
            ? <button type="button" className="perigo" onClick={() => { excluir(atual.id); fechar() }}>Confirmar exclusão</button>
            : <button type="button" onClick={() => setConfirmando(true)}>Excluir</button>)}
          <button type="button" className="empurra" onClick={fechar}>Cancelar</button>
          <button className="principal">{atual ? 'Salvar' : 'Adicionar'}</button>
        </div>
      </form>
    </dialog>
  )
}
