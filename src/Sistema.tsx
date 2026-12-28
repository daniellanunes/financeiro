import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react'
import { Cabecalho } from './componentes/Cabecalho'
import { Extras } from './componentes/Extras'
import { FormLancamento } from './componentes/FormLancamento'
import type { Repositorio } from './dados/repositorio'
import { hojeNoBrasil, resumir } from './dominio/resumo'
import { ESPACOS, type Lancamento, type Perfil, type Tema, type TipoEspaco } from './dominio/tipos'
import { irPara, useRota } from './rota'
import { Ajustes } from './telas/Ajustes'
import { EscolhaTema } from './telas/EscolhaTema'
import { Lancamentos } from './telas/Lancamentos'
import { Azulejo } from './temas/Azulejo'
import { Cedula } from './temas/Cedula'
import { Jardim } from './temas/Jardim'
import { comTransicao } from './temas/transicao'

const INICIO = { cedula: Cedula, azulejo: Azulejo, jardim: Jardim }

type Props = {
  repo: Repositorio
  sair: () => void
  /** Só na demonstração. */
  hojeFixo?: string
  conta?: { email: string; usaSenha: boolean }
  excluirConta?: (senha: string) => Promise<void>
}

const NAO_SALVAS = 'Há alterações que ainda não foram salvas. Mantenha o aplicativo aberto até a conexão voltar.'

function useHoje(fixo?: string) {
  const [hoje, setHoje] = useState(() => fixo ?? hojeNoBrasil())
  useEffect(() => {
    if (fixo) return
    const conferir = () => setHoje(hojeNoBrasil())
    const relogio = setInterval(conferir, 60_000)
    document.addEventListener('visibilitychange', conferir)
    return () => {
      clearInterval(relogio)
      document.removeEventListener('visibilitychange', conferir)
    }
  }, [fixo])
  return hoje
}

/** Vira verdadeiro quando a espera passa do tempo dado. */
function useDemora(esperando: boolean, ms: number) {
  const [demorou, setDemorou] = useState(false)
  useEffect(() => {
    if (!esperando) return setDemorou(false)
    const t = setTimeout(() => setDemorou(true), ms)
    return () => clearTimeout(t)
  }, [esperando, ms])
  return demorou
}

export function Sistema({ repo, sair, hojeFixo, conta, excluirConta }: Props) {
  const hoje = useHoje(hojeFixo)
  const rota = useRota()
  const [perfil, setPerfil] = useState<Perfil | null>(null)
  const [espaco, setEspaco] = useState<TipoEspaco>('pessoal')
  const [dados, setDados] = useState<Partial<Record<TipoEspaco, Lancamento[]>>>({})
  const [erro, setErro] = useState('')
  const [edicao, setEdicao] = useState<Lancamento | 'novo' | null>(null)

  const falhou = useCallback((e: unknown) => {
    console.error('Falha ao acessar os dados', (e as { code?: string })?.code ?? '')
    setErro('Não foi possível acessar seus dados. Verifique a internet e as regras do banco.')
  }, [])

  useEffect(() => repo.observarPerfil(setPerfil, falhou), [repo, falhou])
  // Os três espaços ficam abertos, para a troca ser imediata.
  useEffect(() => {
    const parar = ESPACOS.map(e => repo.observar(e, l => setDados(d => ({ ...d, [e]: l })), falhou))
    return () => parar.forEach(p => p())
  }, [repo, falhou])

  const tema: Tema = perfil?.tema ?? 'cedula'
  useLayoutEffect(() => {
    document.body.className = tema
    document.body.dataset.espaco = espaco
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', getComputedStyle(document.body).getPropertyValue('--bg').trim())
  }, [tema, espaco])
  useEffect(() => () => {
    document.body.className = 'cedula'
    document.body.dataset.espaco = 'pessoal'
  }, [])

  const lancamentos = dados[espaco]
  const saldoInicial = perfil?.saldos[espaco] ?? 0
  const resumo = useMemo(() => (lancamentos ? resumir(lancamentos, saldoInicial, hoje) : null), [lancamentos, saldoInicial, hoje])

  // O Firestore só confirma quando o servidor responde; a tela já muda antes disso.
  const [naFila, setNaFila] = useState(0)
  const enviar = (p: Promise<void>) => {
    setNaFila(n => n + 1)
    return p.then(() => { setErro(''); return true }, e => { falhou(e); return false }).finally(() => setNaFila(n => n - 1))
  }
  const salvando = naFila > 0
  const naoSalvou = useDemora(salvando, 2500)
  useEffect(() => {
    if (!salvando) return
    const segurar = (e: BeforeUnloadEvent) => e.preventDefault()
    addEventListener('beforeunload', segurar)
    return () => removeEventListener('beforeunload', segurar)
  }, [salvando])
  const sairComCuidado = () => {
    if (!salvando || confirm('Há alterações que ainda não foram salvas e serão perdidas. Sair mesmo assim?')) sair()
  }
  const carregando = !perfil || !resumo
  const demorou = useDemora(carregando, 6000)

  const salvarPerfil = (p: Perfil) => {
    setPerfil(p)
    return enviar(repo.salvarPerfil(p))
  }
  const trocarTema = (novo: Tema, origem: { x: number; y: number }) => {
    if (perfil && novo !== perfil.tema) comTransicao(origem, () => void salvarPerfil({ ...perfil, tema: novo }))
  }

  const aviso = erro ? <div className="aviso" role="alert"><span>{erro}</span><button onClick={() => setErro('')}>Fechar</button></div>
    : naoSalvou && <div className="aviso" role="status"><span>{NAO_SALVAS}</span></div>
  if (!perfil || !lancamentos || !resumo) {
    return (
      <div className="espera">
        <p role="status">{erro || (demorou ? 'A conexão está demorando. Seus dados aparecem assim que ela voltar.' : 'Carregando')}</p>
        {(erro || demorou) && <button className="secundario" onClick={sair}>Sair</button>}
      </div>
    )
  }
  if (!perfil.tema) return <EscolhaTema escolher={trocarTema} />

  const cabecalho = <Cabecalho espaco={espaco} trocarEspaco={setEspaco} tema={tema} trocarTema={trocarTema} rota={rota} lancar={() => setEdicao('novo')} demo={!conta} />
  const Inicio = INICIO[tema]
  return (
    <>
      <main>
        {rota === 'lancamentos' ? (
          <Lancamentos key={espaco} cabecalho={cabecalho} lancamentos={lancamentos} hoje={hoje} abrir={setEdicao} pagar={l => void enviar(repo.salvar({ ...l, pago: true }))} />
        ) : rota === 'ajustes' ? (
          <Ajustes cabecalho={cabecalho} perfil={perfil} salvar={salvarPerfil} trocarTema={trocarTema} exportar={repo.exportar} conta={conta} sair={sairComCuidado} excluirConta={excluirConta} />
        ) : (
          <Inicio cabecalho={cabecalho} resumo={resumo} hoje={hoje} espaco={espaco} abrir={setEdicao} novo={() => setEdicao('novo')}
            extras={<Extras espaco={espaco} lancamentos={lancamentos} resumo={resumo} hoje={hoje} />} />
        )}
      </main>
      {edicao && (
        <FormLancamento espaco={espaco} hoje={hoje} atual={edicao === 'novo' ? null : edicao} fechar={() => setEdicao(null)}
          salvar={l => { void enviar(repo.salvar(l)); if (rota === 'ajustes') irPara('') }} excluir={id => void enviar(repo.excluir(id))} />
      )}
      {aviso}
    </>
  )
}
