import { FirebaseError, initializeApp } from 'firebase/app'
import {
  connectAuthEmulator, createUserWithEmailAndPassword, deleteUser, EmailAuthProvider, getAuth, GoogleAuthProvider, onAuthStateChanged,
  reauthenticateWithCredential, reauthenticateWithPopup, sendEmailVerification, sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, signOut, type User,
} from 'firebase/auth'
import { connectFirestoreEmulator, initializeFirestore, memoryLocalCache } from 'firebase/firestore'
import type { ConfigFirebase } from './config'
import { apagarTudo, criarRepositorioFirestore } from './repositorioFirestore'

export type Conta = { uid: string; email: string; verificado: boolean; usaSenha: boolean }

const emulador = import.meta.env.MODE === 'emulador'

export function iniciarFirebase(config: ConfigFirebase) {
  const app = initializeApp(config)
  const auth = getAuth(app)
  auth.languageCode = 'pt-BR'
  // Só na memória: nenhum lançamento fica gravado no aparelho.
  const db = initializeFirestore(app, { localCache: memoryLocalCache() })
  if (emulador) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
    connectFirestoreEmulator(db, '127.0.0.1', 8080)
  }
  const comoConta = (u: User): Conta => ({ uid: u.uid, email: u.email ?? '', verificado: u.emailVerified, usaSenha: u.providerData.some(p => p.providerId === 'password') })
  const atual = () => {
    if (!auth.currentUser) throw new Error('Sessão encerrada')
    return auth.currentUser
  }
  return {
    observarConta: (f: (c: Conta | null) => void) => onAuthStateChanged(auth, async u => {
      // Quem confirmou o e-mail e só recarregou a página ainda tem um token antigo, que as regras recusam.
      if (u?.emailVerified) {
        try {
          if (!(await u.getIdTokenResult()).claims.email_verified) await u.getIdToken(true)
        } catch { /* sem conexão: a tela avisa */ }
      }
      if (auth.currentUser?.uid === u?.uid) f(u && comoConta(u))
    }),
    entrarComGoogle: () => signInWithPopup(auth, new GoogleAuthProvider()),
    entrar: (email: string, senha: string) => signInWithEmailAndPassword(auth, email, senha),
    async criarConta(email: string, senha: string) {
      const { user } = await createUserWithEmailAndPassword(auth, email, senha)
      await sendEmailVerification(user).catch(() => {}) // a tela seguinte tem "Enviar de novo"
    },
    recuperar: (email: string) => sendPasswordResetEmail(auth, email),
    reenviar: () => sendEmailVerification(atual()),
    async conferirEmail() {
      const u = atual()
      await u.reload()
      if (u.emailVerified) await u.getIdToken(true)
      return comoConta(u)
    },
    sair: () => signOut(auth),
    async reautenticar(senha: string) {
      const u = atual()
      if (comoConta(u).usaSenha) await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email!, senha))
      else await reauthenticateWithPopup(u, new GoogleAuthProvider())
    },
    async excluirConta() {
      const u = atual()
      if (u.emailVerified) await apagarTudo(db, u.uid)
      await deleteUser(u)
    },
    repositorio: (uid: string) => criarRepositorioFirestore(db, uid),
  }
}
export type Servico = ReturnType<typeof iniciarFirebase>

const MENSAGENS: Record<string, string> = {
  'auth/invalid-credential': 'E-mail ou senha não conferem.',
  'auth/wrong-password': 'E-mail ou senha não conferem.',
  'auth/user-not-found': 'E-mail ou senha não conferem.',
  'auth/invalid-email': 'Confira o e-mail digitado.',
  'auth/email-already-in-use': 'Não foi possível criar a conta. Se você já tem uma, entre ou recupere a senha.',
  'auth/weak-password': 'Use uma senha com pelo menos 8 caracteres.',
  'auth/password-does-not-meet-requirements': 'Essa senha não atende às regras. Use uma mais longa, com letras e números.',
  'auth/requires-recent-login': 'Por segurança, saia, entre de novo e tente outra vez.',
  'auth/too-many-requests': 'Muitas tentativas. Espere alguns minutos e tente de novo.',
  'auth/network-request-failed': 'Sem conexão. Verifique a internet e tente de novo.',
  'auth/popup-blocked': 'O navegador bloqueou a janela do Google. Libere e tente de novo.',
  'auth/popup-closed-by-user': 'A janela do Google foi fechada antes de terminar.',
  'auth/cancelled-popup-request': 'A janela do Google foi fechada antes de terminar.',
  'auth/unauthorized-domain': 'Este endereço ainda não foi autorizado no Firebase, em Authentication, Configurações, Domínios autorizados.',
  'auth/operation-not-allowed': 'Este tipo de login não foi ativado no Firebase, em Authentication, Método de login.',
  'auth/configuration-not-found': 'O login ainda não foi ativado no Firebase, em Authentication.',
  'permission-denied': 'O banco recusou o acesso. Confira se as regras do Firestore foram publicadas.',
  unavailable: 'Sem conexão com o banco. Verifique a internet.',
}
export const explicar = (e: unknown) => (e instanceof FirebaseError && MENSAGENS[e.code]) || 'Algo deu errado. Tente de novo.'
