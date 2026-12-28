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
  // Fica fora do Sistema: ao apagar o perfil, o Sistema acharia que a conta é nova.
  const [exclusao, setExclusao] = useState<'indo' | 'falhou' | null>(null)
  const excluir = async () => {
    setExclusao('indo')
    try {
      await s.excluirConta()
      irPara('')
      setExclusao(null)
    } catch {
      setExclusao('falhou')
    }
  }
  const uid = conta?.verificado ? conta.uid : null
  const repo = useMemo(() => (uid ? s.repositorio(uid) : null), [s, uid])

  if (conta === undefined) return <p className="espera" role="status">Carregando</p>
  if (!conta) return <Entrada verDemo={verDemo}><Entrar servico={s} /></Entrada>
  if (!repo) return <Entrada verDemo={verDemo}><ConfirmarEmail servico={s} conta={conta} aoConfirmar={setConta} /></Entrada>
  if (exclusao) {
    return (
      <div className="espera">
        <p role="status">{exclusao === 'indo' ? 'Excluindo sua conta' : 'A exclusão não terminou. Verifique a internet e tente de novo.'}</p>
        {exclusao === 'falhou' && <button className="perigo" onClick={excluir}>Tentar de novo</button>}
        {exclusao === 'falhou' && <button className="secundario" onClick={() => { setExclusao(null); irPara(''); void s.sair() }}>Sair</button>}
      </div>
    )
  }
  // A chave recria tudo quando a conta muda: nada da pessoa anterior continua na tela.
  return <Sistema key={conta.uid} repo={repo} conta={conta} excluirConta={async senha => { await s.reautenticar(senha); void excluir() }} sair={() => { irPara(''); void s.sair() }} />
}
