import { flushSync } from 'react-dom'

export const semMovimento = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Revela o novo tema em um círculo que nasce no ponto tocado. */
export function comTransicao(origem: { x: number; y: number }, mudar: () => void) {
  if (!document.startViewTransition || semMovimento()) return mudar()
  const raiz = document.documentElement
  raiz.style.setProperty('--vx', `${origem.x}px`)
  raiz.style.setProperty('--vy', `${origem.y}px`)
  document.startViewTransition(() => flushSync(mudar)).finished.catch(() => {})
}
