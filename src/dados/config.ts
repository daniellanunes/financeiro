export type ConfigFirebase = { apiKey: string; authDomain: string; projectId: string; appId: string }
export const NOME_VARIAVEL = 'VITE_FIREBASE_CONFIG'
const GUARDADA = 'tostao:config'

const FORMATO: Record<keyof ConfigFirebase, RegExp> = {
  apiKey: /^[\w-]{10,100}$/,
  // Só os domínios do Firebase, os mesmos liberados na CSP do vercel.json.
  authDomain: /^[a-z0-9-]+\.(firebaseapp\.com|web\.app)$/,
  projectId: /^[a-z0-9-]{4,40}$/,
  appId: /^[\w:.-]{5,100}$/,
}

/** Lê o trecho copiado do Firebase (código ou JSON). Só extrai textos: nunca executa o que foi colado. */
export function lerConfig(texto: string): { config: ConfigFirebase } | { erro: string } {
  if (/private_key|service_account|client_secret/i.test(texto)) {
    return { erro: 'Isto é uma chave secreta de conta de serviço. Não use aqui nem publique. Se ela já vazou, apague-a no Google Cloud. Copie o trecho "firebaseConfig" do aplicativo Web.' }
  }
  const config = {} as ConfigFirebase
  const faltam: string[] = []
  for (const campo of Object.keys(FORMATO) as (keyof ConfigFirebase)[]) {
    const valor = new RegExp(`["']?\\b${campo}\\b["']?\\s*:\\s*["']([^"']+)["']`).exec(texto)?.[1]?.trim()
    if (valor && FORMATO[campo].test(valor)) config[campo] = valor
    else faltam.push(campo)
  }
  return faltam.length ? { erro: `Não encontrei ou não reconheci: ${faltam.join(', ')}. Cole o trecho inteiro do Firebase.` } : { config }
}

export const paraVariavel = (c: ConfigFirebase) => JSON.stringify(c)

/** A variável de ambiente sempre vence. O teste guardado vale só neste navegador e quando não há variável. */
export function configAtual(): { config: ConfigFirebase; origem: 'ambiente' | 'navegador' } | null {
  const doAmbiente = import.meta.env.VITE_FIREBASE_CONFIG as string | undefined
  if (doAmbiente) {
    const r = lerConfig(doAmbiente)
    return 'config' in r ? { config: r.config, origem: 'ambiente' } : null
  }
  const r = lerConfig(localStorage.getItem(GUARDADA) ?? '')
  return 'config' in r ? { config: r.config, origem: 'navegador' } : null
}
/** Existe variável, mas ela não serve. */
export function erroDoAmbiente() {
  const doAmbiente = import.meta.env.VITE_FIREBASE_CONFIG as string | undefined
  const r = doAmbiente ? lerConfig(doAmbiente) : null
  return r && 'erro' in r ? r.erro : null
}
export const testarNesteNavegador = (c: ConfigFirebase) => localStorage.setItem(GUARDADA, paraVariavel(c))
export const esquecerTeste = () => localStorage.removeItem(GUARDADA)
