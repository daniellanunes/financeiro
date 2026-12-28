import { useState } from 'react'
import regras from '../../firestore.rules?raw'
import { configAtual, esquecerTeste, lerConfig, NOME_VARIAVEL, paraVariavel, testarNesteNavegador } from '../dados/config'

function Copiar({ texto, rotulo }: { texto: string; rotulo: string }) {
  const [estado, setEstado] = useState('')
  const copiar = () => navigator.clipboard.writeText(texto).then(() => setEstado('Copiado'), () => setEstado('Selecione o texto e copie'))
  return <button className="secundario" onClick={copiar}>{estado || rotulo}</button>
}
const Fora = ({ href, children }: { href: string; children: string }) => <a href={href} target="_blank" rel="noreferrer">{children}</a>

export function Configurar() {
  const [texto, setTexto] = useState('')
  const [emTeste] = useState(() => configAtual()?.origem === 'navegador')
  const lido = texto.trim() ? lerConfig(texto) : null
  const config = lido && 'config' in lido ? lido.config : null
  const recarregar = () => { location.hash = '/'; location.reload() }

  return (
    <main className="moldura folha configurar">
      <a className="marca" href="#/">Tostão</a>
      <h1>Configurar o login</h1>
      <p>Você precisa de uma conta Google. O plano gratuito do Firebase basta para começar.</p>
      <ol>
        <li>
          <h2>Crie o projeto e ative o login</h2>
          <p>No <Fora href="https://console.firebase.google.com">console do Firebase</Fora>, crie um projeto. Em <b>Authentication</b>, ative os métodos <b>Google</b> e <b>E-mail/senha</b>.</p>
        </li>
        <li>
          <h2>Crie o banco e publique as regras</h2>
          <p>Em <b>Firestore Database</b>, crie o banco em <b>modo de produção</b>, na região <b>southamerica-east1</b> (São Paulo). Abra a aba <b>Regras</b>, troque tudo pelo texto abaixo e clique em <b>Publicar</b>.</p>
          <p className="alerta">Não pule este passo. São as regras que impedem uma pessoa de ver os dados de outra.</p>
          <textarea readOnly rows={7} value={regras} aria-label="Regras do Firestore" />
          <Copiar texto={regras} rotulo="Copiar regras" />
        </li>
        <li>
          <h2>Cole a configuração do aplicativo</h2>
          <p>Em <b>Configurações do projeto</b>, adicione um aplicativo <b>Web</b> e copie o trecho <code>firebaseConfig</code>.</p>
          <p className="suave">Esse trecho identifica o projeto e não é secreto. Nunca cole aqui uma chave de conta de serviço.</p>
          <textarea rows={8} spellCheck={false} value={texto} onChange={e => setTexto(e.target.value)} aria-label="Configuração do Firebase" placeholder="const firebaseConfig = { ... }" />
          {lido && 'erro' in lido && <p className="erro" role="alert">{lido.erro}</p>}
          {config && <p role="status">Projeto <b>{config.projectId}</b> reconhecido.</p>}
        </li>
        <li>
          <h2>Coloque a variável na Vercel</h2>
          {config ? (
            <>
              <p>No projeto da <Fora href="https://vercel.com/dashboard">Vercel</Fora>, abra <b>Settings</b>, <b>Environment Variables</b>, e crie esta variável:</p>
              <dl className="variavel"><dt>Nome</dt><dd><code>{NOME_VARIAVEL}</code></dd><dt>Valor</dt><dd><code>{paraVariavel(config)}</code></dd></dl>
              <div className="acoes esquerda"><Copiar texto={NOME_VARIAVEL} rotulo="Copiar nome" /><Copiar texto={paraVariavel(config)} rotulo="Copiar valor" /></div>
              <p>Depois, faça um novo deploy: a variável só vale a partir dele. Por fim, no Firebase, em <b>Authentication</b>, <b>Settings</b>, <b>Authorized domains</b>, adicione o endereço do seu site.</p>
              <div className="acoes esquerda"><button className="principal" onClick={() => { testarNesteNavegador(config); recarregar() }}>Testar neste navegador</button></div>
              <p className="suave">O teste vale só para você, neste navegador. Para os outros, é a variável que conta.</p>
            </>
          ) : <p className="suave">O nome e o valor aparecem aqui quando o passo 3 estiver certo.</p>}
        </li>
      </ol>
      {emTeste && <div className="acoes esquerda"><button className="secundario" onClick={() => { esquecerTeste(); recarregar() }}>Remover a configuração de teste</button></div>}
    </main>
  )
}
