import { readFileSync } from 'node:fs'
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { collection, collectionGroup, deleteDoc, doc, getDoc, getDocs, setDoc, updateDoc } from 'firebase/firestore'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

let amb: RulesTestEnvironment
const bom = { espaco: 'pessoal', descricao: 'Feira', categoria: 'Mercado', centavos: 9860, tipo: 'saida', data: '2026-12-27', pago: true }
const perfil = { nome: 'Ana', tema: 'cedula', saldos: { pessoal: 0, mei: -5, empresa: 10 } }

beforeAll(async () => {
  amb = await initializeTestEnvironment({ projectId: 'demo-tostao', firestore: { rules: readFileSync('firestore.rules', 'utf8') } })
})
beforeEach(async () => {
  await amb.clearFirestore()
  await amb.withSecurityRulesDisabled(async c => {
    await setDoc(doc(c.firestore(), 'usuarios/ana'), perfil)
    await setDoc(doc(c.firestore(), 'usuarios/ana/lancamentos/1'), bom)
  })
})
afterAll(() => amb.cleanup())

const como = (uid: string, email_verified = true) => amb.authenticatedContext(uid, { email_verified }).firestore()
const visitante = () => amb.unauthenticatedContext().firestore()

describe('isolamento', () => {
  it('a dona lê, grava e exclui', async () => {
    const db = como('ana')
    expect((await assertSucceeds(getDocs(collection(db, 'usuarios/ana/lancamentos')))).size).toBe(1)
    await assertSucceeds(getDoc(doc(db, 'usuarios/ana')))
    await assertSucceeds(setDoc(doc(db, 'usuarios/ana/lancamentos/2'), bom))
    await assertSucceeds(updateDoc(doc(db, 'usuarios/ana/lancamentos/1'), { centavos: 5 }))
    await assertSucceeds(setDoc(doc(db, 'usuarios/ana'), { ...perfil, tema: null }))
    await assertSucceeds(deleteDoc(doc(db, 'usuarios/ana/lancamentos/1')))
    await assertSucceeds(deleteDoc(doc(db, 'usuarios/ana')))
  })
  it.each(['outra pessoa', 'visitante', 'e-mail não verificado'])('%s não lê nem grava', async quem => {
    const db = quem === 'visitante' ? visitante() : quem === 'outra pessoa' ? como('beto') : como('ana', false)
    await assertFails(getDoc(doc(db, 'usuarios/ana')))
    await assertFails(getDocs(collection(db, 'usuarios/ana/lancamentos')))
    await assertFails(setDoc(doc(db, 'usuarios/ana/lancamentos/9'), bom))
    await assertFails(setDoc(doc(db, 'usuarios/ana'), perfil))
  })
  it('outra pessoa não exclui; ninguém lista usuários nem usa outras coleções', async () => {
    await assertFails(deleteDoc(doc(como('beto'), 'usuarios/ana/lancamentos/1')))
    await assertFails(deleteDoc(doc(como('beto'), 'usuarios/ana')))
    await assertFails(getDocs(collection(como('ana'), 'usuarios')))
    await assertFails(getDocs(collectionGroup(como('beto'), 'lancamentos')))
    await assertFails(setDoc(doc(como('ana'), 'qualquer/1'), { a: 1 }))
    await assertFails(setDoc(doc(como('ana'), 'usuarios/ana/outra/1'), { a: 1 }))
  })
})

describe('formato', () => {
  it.each(Object.entries({
    'centavos decimal': { centavos: 1.5 }, 'centavos zero': { centavos: 0 }, 'centavos negativo': { centavos: -1 }, 'centavos enorme': { centavos: 1e12 }, 'centavos texto': { centavos: '5' },
    'campo extra': { admin: true }, 'espaço inválido': { espaco: 'x' }, 'tipo inválido': { tipo: 'x' }, 'data inválida': { data: '27/12/2026' }, 'ano 0026': { data: '0026-12-27' }, 'mês 13': { data: '2026-13-01' },
    'descrição vazia': { descricao: '' }, 'descrição longa': { descricao: 'a'.repeat(61) }, 'pago texto': { pago: 'sim' },
  }))('recusa %s', async (_, troca) => {
    await assertFails(setDoc(doc(como('ana'), 'usuarios/ana/lancamentos/2'), { ...bom, ...troca }))
    await assertFails(updateDoc(doc(como('ana'), 'usuarios/ana/lancamentos/1'), troca))
  })
  it('recusa campo faltando e perfil inválido', async () => {
    const { pago: _, ...sem } = bom
    await assertFails(setDoc(doc(como('ana'), 'usuarios/ana/lancamentos/2'), sem))
    await assertFails(setDoc(doc(como('ana'), 'usuarios/ana'), { ...perfil, tema: 'x' }))
    await assertFails(setDoc(doc(como('ana'), 'usuarios/ana'), { ...perfil, admin: true }))
    await assertFails(setDoc(doc(como('ana'), 'usuarios/ana'), { ...perfil, saldos: { pessoal: 1 } }))
  })
})
