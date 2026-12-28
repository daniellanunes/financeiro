import { lazy, Suspense, useMemo, useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { configAtual, erroDoAmbiente, NOME_VARIAVEL } from './dados/config'
import { criarDemonstracao, HOJE_DEMO } from './dados/demonstracao'
import { TEMAS, type Tema } from './dominio/tipos'
import { irPara, useRota } from './rota'
import { Sistema } from './Sistema'
import { Entrada } from './telas/Entrada'

const AreaReal = lazy(() => import('./AreaReal').then(m => ({ default: m.AreaReal })))
const Configurar = lazy(() => import('./telas/Configurar').then(m => ({ default: m.Configurar })))

const TEMA_DEMO = 'tostao:tema-demo'
const temaDaDemo = (): Tema => TEMAS.find(t => t === sessionStorage.getItem(TEMA_DEMO)) ?? 'cedula'

function Demonstracao({ sair }: { sair: () => void }) {
  const repo = useMemo(() => criarDemonstracao(temaDaDemo(), t => t && sessionStorage.setItem(TEMA_DEMO, t)), [])
  return <Sistema repo={repo} hojeFixo={HOJE_DEMO} sair={sair} />
}

function NovaVersao() {
  const { needRefresh: [ha, setHa], updateServiceWorker } = useRegisterSW()
  if (!ha) return null
  return (
    <div className="aviso" role="status">
      <span>Há uma versão nova do Tostão.</span>
      <button onClick={() => updateServiceWorker(true)}>Atualizar</button>
      <button onClick={() => setHa(false)}>Depois</button>
    </div>
  )
}

export function App() {
  const rota = useRota()
  const [demo, setDemo] = useState(() => sessionStorage.getItem('tostao:demo') === '1')
  const [config] = useState(configAtual)
  const trocarDemo = (sim: boolean) => {
    if (sim) sessionStorage.setItem('tostao:demo', '1')
    else sessionStorage.removeItem('tostao:demo')
    irPara('')
    setDemo(sim)
  }
  return (
    <>
      <Suspense fallback={<p className="espera" role="status">Carregando</p>}>
        {demo ? <Demonstracao sair={() => trocarDemo(false)} />
          : rota === 'configurar' && config?.origem !== 'ambiente' ? <Configurar />
          : config ? <AreaReal config={config.config} verDemo={() => trocarDemo(true)} />
          : <Entrada verDemo={() => trocarDemo(true)}><SemLogin /></Entrada>}
      </Suspense>
      <NovaVersao />
    </>
  )
}

function SemLogin() {
  const erro = erroDoAmbiente()
  if (erro) return <div className="sem-login"><p className="erro">A variável {NOME_VARIAVEL} não foi reconhecida.</p><p>{erro}</p><p>Corrija na Vercel e faça um novo deploy.</p></div>
  return (
    <div className="sem-login">
      <p>O login desta cópia ainda não foi configurado.</p>
      <button className="secundario" onClick={() => irPara('configurar')}>Configurar o login</button>
    </div>
  )
}
