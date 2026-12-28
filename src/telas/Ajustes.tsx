import { useState, type ReactNode } from 'react'
import { explicarSeguro } from '../dados/erros'
import { formatarReais, lerSaldo, paraCampo } from '../dominio/dinheiro'
import { ESPACOS, NOME_ESPACO, type Lancamento, type Perfil, type Tema, type TipoEspaco } from '../dominio/tipos'
import { OpcoesDeTema } from './EscolhaTema'

type Props = {
  cabecalho: ReactNode
  perfil: Perfil
  /** Responde verdadeiro só quando o servidor confirma. */
  salvar: (p: Perfil) => Promise<boolean>
  trocarTema: (t: Tema, origem: { x: number; y: number }) => void
  exportar: () => Promise<Lancamento[]>
  sair: () => void
  conta?: { email: string; usaSenha: boolean }
  excluirConta?: (senha: string) => Promise<void>
}

const comoTexto = (c: number) => (c === 0 ? '' : (c < 0 ? '-' : '') + paraCampo(c))

export function Ajustes({ cabecalho, perfil, salvar, trocarTema, exportar, sair, conta, excluirConta }: Props) {
  const [nome, setNome] = useState(perfil.nome)
  const [saldos, setSaldos] = useState<Record<TipoEspaco, string>>({ pessoal: comoTexto(perfil.saldos.pessoal), mei: comoTexto(perfil.saldos.mei), empresa: comoTexto(perfil.saldos.empresa) })
  const [recado, setRecado] = useState('')
  const [erro, setErro] = useState('')

  const gravar = async (e: React.FormEvent) => {
    e.preventDefault()
    const novos = { ...perfil.saldos }
    for (const s of ESPACOS) {
      const v = lerSaldo(saldos[s])
      if (v === null) {
        setRecado('')
        return setErro(`Confira o saldo inicial de ${NOME_ESPACO[s]}. Use um valor como 1.250,00.`)
      }
      novos[s] = v
    }
    setErro('')
    setRecado('Salvando')
    setRecado((await salvar({ ...perfil, nome: nome.trim(), saldos: novos })) ? 'Alterações salvas.' : '')
  }
  const baixar = async () => {
    try {
      const url = URL.createObjectURL(new Blob([JSON.stringify({ perfil, lancamentos: await exportar() }, null, 2)], { type: 'application/json' }))
      const a = document.createElement('a')
      a.href = url
      a.download = 'tostao-meus-dados.json'
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (e) {
      setErro(await explicarSeguro(e))
    }
  }

  return (
    <div className="moldura">
      {cabecalho}
      <div className="folha ajustes">
        <h1>Ajustes</h1>
        <section><h2>Tema</h2><OpcoesDeTema atual={perfil.tema} escolher={trocarTema} /></section>
        <form onSubmit={gravar} noValidate>
          <h2>Dados do sistema</h2>
          <label>Nome<input value={nome} maxLength={60} autoComplete="name" onChange={e => setNome(e.target.value)} /></label>
          <p className="suave">Saldo inicial: quanto havia em cada espaço antes do primeiro lançamento.</p>
          <div className="trio">
            {ESPACOS.map(s => <label key={s}>{NOME_ESPACO[s]}<input inputMode="decimal" placeholder={formatarReais(0)} value={saldos[s]} onChange={e => setSaldos({ ...saldos, [s]: e.target.value })} /></label>)}
          </div>
          <p className="erro" role="alert">{erro}</p>
          <div className="acoes"><button className="principal">Salvar</button><span role="status">{recado}</span></div>
        </form>
        <section>
          <h2>{conta ? 'Conta' : 'Demonstração'}</h2>
          <p>{conta ? <>Você entrou como <b>{conta.email}</b>.</> : 'Os dados são fictícios e voltam ao início quando a página recarrega.'}</p>
          <div className="acoes esquerda">
            <button className="secundario" onClick={baixar}>Baixar meus dados</button>
            <button className="secundario" onClick={sair}>{conta ? 'Sair' : 'Sair da demonstração'}</button>
          </div>
        </section>
        {conta && excluirConta && <Excluir usaSenha={conta.usaSenha} excluir={excluirConta} />}
      </div>
    </div>
  )
}

function Excluir({ usaSenha, excluir }: { usaSenha: boolean; excluir: (senha: string) => Promise<void> }) {
  const [aberto, setAberto] = useState(false)
  const [senha, setSenha] = useState('')
  const [estado, setEstado] = useState<'parado' | 'indo'>('parado')
  const [erro, setErro] = useState('')
  const confirmar = async (e: React.FormEvent) => {
    e.preventDefault()
    setEstado('indo')
    setErro('')
    try {
      await excluir(senha)
    } catch (e) {
      setErro(await explicarSeguro(e))
      setEstado('parado')
    }
  }
  return (
    <section>
      <h2>Excluir conta</h2>
      <p>Apaga a conta e todos os lançamentos. Não dá para desfazer.</p>
      {!aberto ? <div className="acoes esquerda"><button className="perigo" onClick={() => setAberto(true)}>Excluir minha conta</button></div> : (
        <form onSubmit={confirmar}>
          {usaSenha ? <label>Digite sua senha para confirmar<input type="password" autoComplete="current-password" required value={senha} onChange={e => setSenha(e.target.value)} /></label> : <p>Vamos pedir que você entre com o Google mais uma vez.</p>}
          <p className="erro" role="alert">{erro}</p>
          <div className="acoes esquerda"><button className="perigo" disabled={estado === 'indo'}>{estado === 'indo' ? 'Excluindo' : 'Excluir tudo'}</button><button type="button" onClick={() => setAberto(false)}>Cancelar</button></div>
        </form>
      )}
    </section>
  )
}
