import { useState } from 'react'
import { explicar, type Conta, type Servico } from '../dados/firebase'

type Modo = 'entrar' | 'criar' | 'recuperar'
const TEXTO: Record<Modo, { botao: string }> = { entrar: { botao: 'Entrar' }, criar: { botao: 'Criar conta' }, recuperar: { botao: 'Enviar link' } }

export function Entrar({ servico }: { servico: Servico }) {
  const [modo, setModo] = useState<Modo>('entrar')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')
  const [recado, setRecado] = useState('')

  const tentar = async (f: () => Promise<unknown>) => {
    setOcupado(true)
    setErro('')
    setRecado('')
    try {
      await f()
    } catch (e) {
      setErro(explicar(e))
    } finally {
      setOcupado(false)
    }
  }
  const enviar = (e: React.FormEvent) => {
    e.preventDefault()
    if (modo === 'criar' && senha.length < 8) return setErro('Use uma senha com pelo menos 8 caracteres.')
    void tentar(async () => {
      if (modo === 'entrar') await servico.entrar(email, senha)
      else if (modo === 'criar') await servico.criarConta(email, senha)
      else {
        await servico.recuperar(email).catch(e => { if (e?.code !== 'auth/user-not-found') throw e })
        setRecado('Se houver uma conta com esse e-mail, o link chega em alguns minutos.')
      }
    })
  }
  const ir = (m: Modo) => { setModo(m); setErro(''); setRecado('') }

  return (
    <form className="login" onSubmit={enviar}>
      <button type="button" className="secundario largo" disabled={ocupado} onClick={() => tentar(servico.entrarComGoogle)}>Entrar com Google</button>
      <label>E-mail<input type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} /></label>
      {modo !== 'recuperar' && <label>Senha<input type="password" required autoComplete={modo === 'criar' ? 'new-password' : 'current-password'} value={senha} onChange={e => setSenha(e.target.value)} /></label>}
      <p className="erro" role="alert">{erro}</p>
      {recado && <p role="status">{recado}</p>}
      <button className="secundario largo" disabled={ocupado}>{ocupado ? 'Aguarde' : TEXTO[modo].botao}</button>
      <div className="trocas">
        {modo !== 'entrar' && <button type="button" onClick={() => ir('entrar')}>Já tenho conta</button>}
        {modo !== 'criar' && <button type="button" onClick={() => ir('criar')}>Quero criar uma conta</button>}
        {modo === 'entrar' && <button type="button" onClick={() => ir('recuperar')}>Esqueci a senha</button>}
      </div>
    </form>
  )
}

export function ConfirmarEmail({ servico, conta, aoConfirmar }: { servico: Servico; conta: Conta; aoConfirmar: (c: Conta) => void }) {
  const [recado, setRecado] = useState('')
  const [apagar, setApagar] = useState(false)
  const conferir = async () => {
    try {
      const c = await servico.conferirEmail()
      if (c.verificado) aoConfirmar(c)
      else setRecado('Ainda não recebemos a confirmação. Abra o link do e-mail e tente de novo.')
    } catch (e) { setRecado(explicar(e)) }
  }
  const reenviar = () => servico.reenviar().then(() => setRecado('Enviamos outro link.'), e => setRecado(explicar(e)))
  return (
    <div className="login">
      <h2>Confirme seu e-mail</h2>
      <p>Abra o link enviado para <b>{conta.email}</b>. Confira também a caixa de spam. Se não chegou, envie de novo.</p>
      <button className="secundario largo" onClick={conferir}>Já confirmei</button>
      <p role="status">{recado}</p>
      <div className="trocas"><button onClick={reenviar}>Enviar de novo</button><button onClick={() => servico.sair()}>Usar outra conta</button><button onClick={() => apagar ? servico.excluirConta().catch(e => setRecado(explicar(e))) : setApagar(true)}>{apagar ? 'Confirmar: excluir esta conta' : 'Excluir esta conta'}</button></div>
    </div>
  )
}
