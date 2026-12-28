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
  const enviar = (p: Promise<void>) => void p.then(() => setErro(''), falhou)
  const salvarPerfil = (p: Perfil) => {
    setPerfil(p)
    enviar(repo.salvarPerfil(p))
  }
  const trocarTema = (novo: Tema, origem: { x: number; y: number }) => {
    if (perfil && novo !== perfil.tema) comTransicao(origem, () => salvarPerfil({ ...perfil, tema: novo }))
  }

  const aviso = erro && <div className="aviso" role="alert"><span>{erro}</span><button onClick={() => setErro('')}>Fechar</button></div>
  if (!perfil || !lancamentos || !resumo) return <>{!erro && <p className="espera" role="status">Carregando</p>}{aviso}{erro && <button className="secundario solto" onClick={sair}>Sair</button>}</>
  if (!perfil.tema) return <EscolhaTema escolher={trocarTema} />

  const cabecalho = <Cabecalho espaco={espaco} trocarEspaco={setEspaco} tema={tema} trocarTema={trocarTema} rota={rota} lancar={() => setEdicao('novo')} demo={!conta} />
  const Inicio = INICIO[tema]
  return (
    <>
      <main>
        {rota === 'lancamentos' ? (
          <Lancamentos key={espaco} cabecalho={cabecalho} lancamentos={lancamentos} hoje={hoje} abrir={setEdicao} pagar={l => enviar(repo.salvar({ ...l, pago: true }))} />
        ) : rota === 'ajustes' ? (
          <Ajustes cabecalho={cabecalho} perfil={perfil} salvar={salvarPerfil} trocarTema={trocarTema} exportar={repo.exportar} conta={conta} sair={sair} excluirConta={excluirConta} />
        ) : (
          <Inicio cabecalho={cabecalho} resumo={resumo} hoje={hoje} espaco={espaco} abrir={setEdicao} novo={() => setEdicao('novo')}
            extras={<Extras espaco={espaco} lancamentos={lancamentos} resumo={resumo} hoje={hoje} />} />
        )}
      </main>
      {edicao && (
        <FormLancamento espaco={espaco} hoje={hoje} atual={edicao === 'novo' ? null : edicao} fechar={() => setEdicao(null)}
          salvar={l => { enviar(repo.salvar(l)); if (rota === 'ajustes') irPara('') }} excluir={id => enviar(repo.excluir(id))} />
      )}
      {aviso}
    </>
  )
}
