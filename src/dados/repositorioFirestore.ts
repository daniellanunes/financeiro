import { collection, deleteDoc, doc, getDocsFromServer, limit, onSnapshot, query, setDoc, where, writeBatch, type Firestore } from 'firebase/firestore'
import { ESPACOS, PERFIL_VAZIO, TEMAS, type Lancamento, type Perfil } from '../dominio/tipos'
import type { Repositorio } from './repositorio'

function comoPerfil(d: Record<string, unknown> | undefined): Perfil {
  if (!d) return PERFIL_VAZIO
  const saldos = { ...PERFIL_VAZIO.saldos }
  for (const e of ESPACOS) {
    const v = (d.saldos as Record<string, unknown> | undefined)?.[e]
    if (Number.isSafeInteger(v)) saldos[e] = v as number
  }
  return { nome: typeof d.nome === 'string' ? d.nome : '', tema: TEMAS.find(t => t === d.tema) ?? null, saldos }
}

/**
 * Sem conexão, o Firestore entrega um resultado vazio vindo do cache. Tratar isso como "conta nova"
 * apagaria o perfil verdadeiro. Por isso nada aparece antes da primeira resposta do servidor.
 */
export function criarRepositorioFirestore(db: Firestore, uid: string): Repositorio {
  const usuario = doc(db, 'usuarios', uid)
  const lancamentos = collection(usuario, 'lancamentos')
  return {
    observar(espaco, aoMudar, aoErrar) {
      let respondeu = false
      return onSnapshot(query(lancamentos, where('espaco', '==', espaco)), { includeMetadataChanges: true }, s => {
        respondeu ||= !s.metadata.fromCache
        if (respondeu) aoMudar(s.docs.map(d => ({ ...d.data(), id: d.id }) as Lancamento))
      }, aoErrar)
    },
    salvar: ({ id, ...dados }) => setDoc(doc(lancamentos, id), dados),
    excluir: id => deleteDoc(doc(lancamentos, id)),
    observarPerfil(aoMudar, aoErrar) {
      let respondeu = false
      return onSnapshot(usuario, { includeMetadataChanges: true }, d => {
        respondeu ||= !d.metadata.fromCache
        if (respondeu) aoMudar(comoPerfil(d.data()))
      }, aoErrar)
    },
    salvarPerfil: p => setDoc(usuario, p),
    exportar: async () => (await getDocsFromServer(lancamentos)).docs.map(d => ({ ...d.data(), id: d.id }) as Lancamento),
  }
}

export async function apagarTudo(db: Firestore, uid: string) {
  const usuario = doc(db, 'usuarios', uid)
  for (;;) {
    const parte = await getDocsFromServer(query(collection(usuario, 'lancamentos'), limit(400)))
    if (parte.empty) break
    const lote = writeBatch(db)
    parte.docs.forEach(d => lote.delete(d.ref))
    await lote.commit()
  }
  await deleteDoc(usuario)
}
