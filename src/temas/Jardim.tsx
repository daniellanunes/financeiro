import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Lista, SemLancamentos } from '../componentes/Lista'
import { formatarReais } from '../dominio/dinheiro'
import type { Categoria } from '../dominio/resumo'
import { arredondar, centroide, crescer, larguraEm, moldura, plantar, type Canteiro } from './geometria'
import { Numeros, Saldo } from './Numeros'
import { semMovimento } from './transicao'
import type { PropsInicio } from './tipos'

const CORES: [fundo: string, texto: string][] = [
  ['#f0508a', '#2e0014'], ['#ffb51f', '#2c2100'], ['#86bf3c', '#132000'], ['#f4753a', '#2f0f00'],
  ['#f7f0cf', '#1f2d14'], ['#4cc3b0', '#00251f'], ['#c79af0', '#220a38'], ['#ffd9c2', '#3a1500'],
]
const PASSOS = 300

type Desenho = { nome: string; centavos: number; cor: number; d: string; x: number; y: number; letra: number; comValor: boolean; cabe: boolean }

function desenhar(s: Canteiro): Desenho | null {
  if (s.forma.length < 3) return null
  const { x, y } = centroide(s.forma), R = arredondar(s.forma, x, y), valor = formatarReais(s.centavos, false)
  const livre = (z: number, dois: boolean) => Math.min(larguraEm(R, x, y - z * (dois ? 0.85 : 0.45)), larguraEm(R, x, y + z * (dois ? 0.75 : 0.45))) - 14
  const nome = s.nome.length * 0.58
  let letra = 36, comValor = true
  while (letra > 14 && livre(letra, true) < Math.max(nome * letra, valor.length * 0.33 * letra)) letra--
  if (letra === 14) {
    comValor = false
    letra = 20
    while (letra > 12 && livre(letra, false) < nome * letra) letra--
  }
  return {
    nome: s.nome, centavos: s.centavos, cor: s.cor, x, y, letra, comValor, cabe: comValor || livre(letra, false) >= nome * letra,
    d: 'M' + R.map(p => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L') + 'Z',
  }
}

export function Canteiros({ categorias, chave, escolhida, escolher }: { categorias: Categoria[]; chave: string; escolhida?: string | null; escolher?: (nome: string) => void }) {
  const caixa = useRef<HTMLDivElement>(null)
  const guardado = useRef<{ chave: string; S: Canteiro[] }>({ chave: '', S: [] })
  const [tam, setTam] = useState<[number, number] | null>(null)
  const [desenhos, setDesenhos] = useState<Desenho[]>([])

  useLayoutEffect(() => {
    const medir = () => {
      const { clientWidth: w, clientHeight: h } = caixa.current!
      setTam(t => (t && t[0] === w && t[1] === h ? t : [w, h]))
    }
    medir()
    const obs = new ResizeObserver(medir)
    obs.observe(caixa.current!)
    return () => obs.disconnect()
  }, [])

  useEffect(() => {
    if (!tam || !tam[0] || !tam[1]) return
    const [W, H] = tam, nova = `${chave}|${W}|${H}`, borda = moldura(W, H)
    const S = plantar(categorias, W, H, guardado.current.chave === nova ? guardado.current.S : [])
    guardado.current = { chave: nova, S }
    const mostrar = () => setDesenhos(S.map(desenhar).filter(d => d !== null))
    let n = 0, quadro = 0
    if (semMovimento()) {
      while (n++ < PASSOS) crescer(S, W, H, borda)
      mostrar()
      return
    }
    const passo = () => {
      for (let i = 0; i < 4; i++, n++) crescer(S, W, H, borda)
      mostrar()
      if (n < PASSOS) quadro = requestAnimationFrame(passo)
    }
    passo()
    return () => cancelAnimationFrame(quadro)
  }, [categorias, chave, tam])

  return (
    <div className="plano" ref={caixa}>
      {tam && (
        <svg viewBox={`0 0 ${tam[0]} ${tam[1]}`} className={escolhida ? 'tem' : ''} role={escolher ? 'group' : undefined} aria-label={escolher ? 'Gastos do mês por categoria' : undefined} aria-hidden={escolher ? undefined : true}>
          {desenhos.map(d => {
            const [fundo, texto] = CORES[d.cor % CORES.length]!
            const acao = escolher && {
              role: 'button', tabIndex: 0, 'aria-pressed': d.nome === escolhida, 'aria-label': `${d.nome}, ${formatarReais(d.centavos)}`,
              onClick: () => escolher(d.nome),
              onKeyDown: (e: React.KeyboardEvent) => {
                if (e.key !== 'Enter' && e.key !== ' ') return
                e.preventDefault()
                escolher(d.nome)
              },
            }
            return (
              <g key={d.nome} {...acao}>
                <title>{`${d.nome}: ${formatarReais(d.centavos)}`}</title>
                <path d={d.d} fill={fundo} />
                {d.cabe && <text x={d.x} y={d.y + (d.comValor ? 0 : d.letra * 0.34)} fontSize={d.letra} fontWeight="700" fill={texto}>{d.nome}</text>}
                {d.comValor && <text x={d.x} y={d.y + Math.max(15, d.letra * 0.75)} fontSize={Math.max(12, d.letra * 0.58)} fontWeight="500" fill={texto}>{formatarReais(d.centavos, false)}</text>}
              </g>
            )
          })}
        </svg>
      )}
    </div>
  )
}

export function Jardim({ cabecalho, resumo, hoje, espaco, extras, abrir, novo }: PropsInicio) {
  const [escolha, setEscolha] = useState<string | null>(null)
  const chave = `${espaco}${hoje.slice(0, 7)}`
  const cat = escolha?.startsWith(chave) ? escolha.slice(chave.length) : null
  const atual = resumo.categorias.some(c => c.nome === cat) ? cat : null
  return (
    <div className="moldura">
      {cabecalho}
      <section className="topo"><Saldo resumo={resumo} /><Numeros resumo={resumo} hoje={hoje} /></section>
      <div className="canteiros">
        {resumo.categorias.length ? (
          <Canteiros categorias={resumo.categorias} chave={chave} escolhida={atual} escolher={n => setEscolha(atual === n ? null : chave + n)} />
        ) : (
          <div className="plano terra">{resumo.doMes.length ? <p>Nenhum gasto pago neste mês.</p> : <SemLancamentos novo={novo} />}</div>
        )}
        <div>
          <section aria-live="polite">
            <h2>{atual ?? 'Até o fim do mês'}</h2>
            <Lista itens={atual ? resumo.doMes.filter(l => l.tipo === 'saida' && l.categoria === atual).reverse() : resumo.pendentes} hoje={hoje} abrir={abrir} vazio="Nada pendente." />
          </section>
          {extras}
        </div>
      </div>
    </div>
  )
}
