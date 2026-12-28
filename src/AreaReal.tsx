import { useEffect, useMemo, useState } from 'react'
import type { ConfigFirebase } from './dados/config'
import { iniciarFirebase, type Conta, type Servico } from './dados/firebase'
import { irPara } from './rota'
import { Sistema } from './Sistema'
import { Entrada } from './telas/Entrada'
import { ConfirmarEmail, Entrar } from './telas/Entrar'

let servico: Servico | undefined

export function AreaReal({ config, verDemo }: { config: ConfigFirebase; verDemo: () => void }) {
  const s = (servico ??= iniciarFirebase(config))
  const [conta, setConta] = useState<Conta | null | undefined>()
  useEffect(() => s.observarConta(setConta), [s])
  const uid = conta?.verificado ? conta.uid : null
  const repo = useMemo(() => (uid ? s.repositorio(uid) : null), [s, uid])

  if (conta === undefined) return <p className="espera" role="status">Carregando</p>
  if (!conta) return <Entrada verDemo={verDemo}><Entrar servico={s} /></Entrada>
  if (!repo) return <Entrada verDemo={verDemo}><ConfirmarEmail servico={s} conta={conta} aoConfirmar={setConta} /></Entrada>
  // A chave recria tudo quando a conta muda: nada da pessoa anterior continua na tela.
  return <Sistema key={conta.uid} repo={repo} conta={conta} excluirConta={async senha => { await s.excluirConta(senha); irPara('') }} sair={() => { irPara(''); void s.sair() }} />
}
