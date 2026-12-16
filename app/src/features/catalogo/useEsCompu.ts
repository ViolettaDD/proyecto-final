// Carril B (spec 02b CA-9). true desde 1024 px de ancho (DESIGN.md: vista de compu).
import { useSyncExternalStore } from 'react'

const CONSULTA = '(min-width: 1024px)'

const medios = () => (typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia(CONSULTA) : null)

function suscribir(avisar: () => void) {
  const m = medios()
  m?.addEventListener('change', avisar)
  return () => m?.removeEventListener('change', avisar)
}

export function useEsCompu(): boolean {
  return useSyncExternalStore(suscribir, () => medios()?.matches ?? false, () => false)
}
