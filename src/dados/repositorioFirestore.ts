import { collection, deleteDoc, doc, getDocs, limit, onSnapshot, query, setDoc, where, writeBatch, type Firestore } from 'firebase/firestore'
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

export function criarRepositorioFirestore(db: Firestore, uid: string): Repositorio {
  const usuario = doc(db, 'usuarios', uid)
  const lancamentos = collection(usuario, 'lancamentos')
  return {
    observar: (espaco, aoMudar, aoErrar) =>
      onSnapshot(query(lancamentos, where('espaco', '==', espaco)), s => aoMudar(s.docs.map(d => ({ ...d.data(), id: d.id }) as Lancamento)), aoErrar),
    salvar: ({ id, ...dados }) => setDoc(doc(lancamentos, id), dados),
    excluir: id => deleteDoc(doc(lancamentos, id)),
    observarPerfil: (aoMudar, aoErrar) => onSnapshot(usuario, d => aoMudar(comoPerfil(d.data())), aoErrar),
    salvarPerfil: p => setDoc(usuario, p),
    exportar: async () => (await getDocs(lancamentos)).docs.map(d => ({ ...d.data(), id: d.id }) as Lancamento),
  }
}

export async function apagarTudo(db: Firestore, uid: string) {
  const usuario = doc(db, 'usuarios', uid)
  for (;;) {
    const parte = await getDocs(query(collection(usuario, 'lancamentos'), limit(400)))
    if (parte.empty) break
    const lote = writeBatch(db)
    parte.docs.forEach(d => lote.delete(d.ref))
    await lote.commit()
  }
  await deleteDoc(usuario)
}
