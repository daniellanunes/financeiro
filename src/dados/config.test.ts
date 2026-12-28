import { expect, it } from 'vitest'
import { lerConfig, paraVariavel } from './config'

const certo = { apiKey: 'AIzaExemplo_123', authDomain: 'meu-app.firebaseapp.com', projectId: 'meu-app', appId: '1:123:web:abc' }
const trecho = `// Import the functions you need
import { initializeApp } from "firebase/app";
const firebaseConfig = {
  apiKey: "AIzaExemplo_123",
  authDomain: "meu-app.firebaseapp.com",
  projectId: "meu-app",
  storageBucket: "meu-app.firebasestorage.app",
  messagingSenderId: '123',
  appId: "1:123:web:abc"
};`

it('lê o trecho copiado do Firebase e a variável pronta', () => {
  expect(lerConfig(trecho)).toEqual({ config: certo })
  expect(lerConfig(paraVariavel(certo))).toEqual({ config: certo })
})
it('recusa chave secreta de conta de serviço', () => {
  const r = lerConfig('{"type":"service_account","private_key":"-----BEGIN","projectId":"x"}')
  expect(r).toHaveProperty('erro', expect.stringContaining('secreta'))
})
it('diz o que falta e recusa domínio estranho', () => {
  expect(lerConfig('apiKey: "AIza1"')).toHaveProperty('erro', expect.stringContaining('authDomain'))
  expect(lerConfig(trecho.replace('meu-app.firebaseapp.com', 'https://golpe.com/x'))).toHaveProperty('erro')
  expect(lerConfig('')).toHaveProperty('erro')
})
