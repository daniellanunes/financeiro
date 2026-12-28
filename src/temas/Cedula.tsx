import { useEffect, useRef } from 'react'
import { Lista, SemLancamentos } from '../componentes/Lista'
import { formatarReais } from '../dominio/dinheiro'
import { comSinal, diaDe, diasNoMes, type Resumo } from '../dominio/resumo'
import { disporRosaceas, type Rosacea } from './geometria'
import { Numeros, Saldo } from './Numeros'
import { semMovimento } from './transicao'
import type { PropsInicio } from './tipos'

function desenharRosacea(g: CanvasRenderingContext2D, o: Rosacea, r: number, cor: string, parte: number) {
  g.strokeStyle = cor
  const voltas = Math.max(7, Math.round(r / 3.1))
  for (let k = 0; k < voltas * parte; k++) {
    const f = k / voltas, a = r * (0.26 + 0.74 * f), amp = r * 0.15 * (1 - 0.35 * f)
    g.beginPath()
    for (let i = 0; i <= 300; i++) {
      const t = (i / 300) * Math.PI * 2
      const raio = a * 0.86 + amp * Math.sin(o.petalas * t + k * 0.42) * Math.cos(o.petalas * t + k * 0.16)
      g.lineTo(o.x + raio * Math.cos(t), o.y + raio * Math.sin(t))
    }
    g.stroke()
  }
}

function useNota(resumo: Resumo, hoje: string, espaco: string) {
  const ref = useRef<HTMLCanvasElement>(null)
  const antes = useRef<{ espaco: string; rosas: Rosacea[] }>({ espaco: '', rosas: [] })
  useEffect(() => {
    const tela = ref.current
    if (!tela) return
    let quadro = 0
    const pintar = (animar: boolean) => {
      cancelAnimationFrame(quadro)
      const estilo = getComputedStyle(tela)
      const cores = ['--l1', '--l2', '--l3'].map(v => estilo.getPropertyValue(v).trim())
      const campo = estilo.getPropertyValue('--campo').trim()
      const W = tela.clientWidth, H = tela.clientHeight, q = Math.min(devicePixelRatio || 1, 2)
      const g = tela.getContext('2d')
      if (!g || !W || !H) return
      tela.width = W * q
      tela.height = H * q
      const rosas = disporRosaceas(resumo.categorias, W, H)
      const velhas = antes.current.espaco === espaco ? antes.current.rosas : []
      antes.current = { espaco, rosas }

      const dias = diasNoMes(hoje), mov = Array<number>(dias + 2).fill(0)
      for (const l of resumo.doMes) mov[diaDe(l.data)]! += comSinal(l)
      const maior = Math.max(...mov.map(Math.abs), 1)
      const inicio = performance.now(), duracao = animar && !semMovimento() ? 1500 : 0

      const passo = (agora: number) => {
        const p = duracao ? Math.min(1, Math.max(0, (agora - inicio) / duracao)) : 1
        const e = 1 - (1 - p) ** 4
        g.setTransform(q, 0, 0, q, 0, 0)
        g.clearRect(0, 0, W, H)
        // Fundo: linhas que ondulam conforme o movimento de cada dia.
        g.lineWidth = 0.6
        g.globalAlpha = 0.3
        g.strokeStyle = cores[1]!
        for (let k = 0; k < 46; k++) {
          g.beginPath()
          for (let x = 0; x <= W + 5; x += 5) {
            const d = (x / W) * dias, i = Math.min(dias, Math.floor(d)), f = Math.min(1, d - i), s = f * f * (3 - 2 * f)
            const v = (mov[i]! * (1 - s) + mov[i + 1]! * s) / maior
            g.lineTo(x, (H * (k + 0.5)) / 46 - Math.cbrt(v) * H * 0.055 * e * Math.sin(k * 0.3 + 1.2))
          }
          g.stroke()
        }
        g.globalAlpha = 0.9
        g.lineWidth = 0.75
        for (const o of rosas.toReversed()) {
          const velha = velhas.find(v => v.nome === o.nome), de = velha?.r ?? o.r * 0.5, r = de + (o.r - de) * e
          g.beginPath()
          g.arc(o.x, o.y, r * 0.98, 0, 7)
          g.fillStyle = campo
          g.fill()
          desenharRosacea(g, o, r, cores[o.cor]!, velha ? 1 : e)
        }
        if (p < 1) quadro = requestAnimationFrame(passo)
      }
      passo(inicio)
    }
    pintar(true)
    let largura = tela.clientWidth
    const obs = new ResizeObserver(() => {
      if (tela.clientWidth !== largura) {
        largura = tela.clientWidth
        pintar(false)
      }
    })
    obs.observe(tela)
    return () => {
      cancelAnimationFrame(quadro)
      obs.disconnect()
    }
  }, [resumo, hoje, espaco])
  return ref
}

/** Rosácea pequena, para legendas e pôsteres. */
export function RosaceaSvg({ petalas, cor, voltas = 5, className }: { petalas: number; cor: string; voltas?: number; className?: string }) {
  const caminhos = Array.from({ length: voltas }, (_, k) => {
    const f = k / voltas, base = 15 * (0.3 + 0.7 * f)
    return 'M' + Array.from({ length: 181 }, (_, i) => {
      const t = (i / 180) * Math.PI * 2
      const r = base * 0.88 + 2.2 * Math.sin(petalas * t + (k * 2.1) / Math.sqrt(voltas)) * Math.cos(petalas * t + (k * 0.8) / Math.sqrt(voltas))
      return `${(17 + r * Math.cos(t)).toFixed(2)} ${(17 + r * Math.sin(t)).toFixed(2)}`
    }).join('L') + 'Z'
  })
  return (
    <svg className={className} viewBox="0 0 34 34" fill="none" stroke={cor} strokeWidth={voltas > 8 ? 0.13 : 0.7} aria-hidden="true">
      {caminhos.map((d, i) => <path key={i} d={d} />)}
    </svg>
  )
}

export function Cedula({ cabecalho, resumo, hoje, espaco, extras, abrir, novo }: PropsInicio) {
  const nota = useNota(resumo, hoje, espaco)
  const vazio = !resumo.doMes.length
  const ultimos = resumo.doMes.filter(l => l.pago && l.data <= hoje).slice(-6).reverse()
  return (
    <div className="moldura">
      {cabecalho}
      <section className="nota">
        <canvas ref={nota} role="img" aria-label="Desenho do mês, com uma rosácea para cada uma das maiores categorias de gasto" />
        <Saldo resumo={resumo} />
        {vazio && <SemLancamentos novo={novo} />}
        <Numeros resumo={resumo} hoje={hoje} />
      </section>
      <div className="colunas">
        <section><h2>Até o fim do mês</h2><Lista itens={resumo.pendentes} hoje={hoje} abrir={abrir} vazio="Nada pendente." />{extras}</section>
        <section>
          <h2>Para onde foi</h2>
          {resumo.categorias.length ? (
            <ul className="tintas">
              {resumo.categorias.map((c, i) => (
                <li key={c.nome}><RosaceaSvg petalas={5 + Math.min(c.quantos, 12) * 2 + (i % 2)} cor={`var(--l${(i % 3) + 1})`} /><span>{c.nome}</span><b>{formatarReais(c.centavos)}</b></li>
              ))}
            </ul>
          ) : <p className="suave vazio">Nenhum gasto neste mês.</p>}
        </section>
        <section><h2>Últimos lançamentos</h2><Lista itens={ultimos} hoje={hoje} abrir={abrir} vazio="Nenhum lançamento pago neste mês." /></section>
      </div>
    </div>
  )
}
