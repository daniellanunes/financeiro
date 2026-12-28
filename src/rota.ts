import { useSyncExternalStore } from 'react'

export type Rota = '' | 'lancamentos' | 'ajustes' | 'configurar'
const ler = () => location.hash.replace(/^#\/?/, '')
const assinar = (f: () => void) => {
  addEventListener('hashchange', f)
  return () => removeEventListener('hashchange', f)
}
export const useRota = () => useSyncExternalStore(assinar, ler) as Rota
export const irPara = (r: Rota) => {
  location.hash = `/${r}`
  scrollTo(0, 0)
}
