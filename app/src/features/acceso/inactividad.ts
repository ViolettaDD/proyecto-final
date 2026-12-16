// Carril A. Cierre de sesión tras 1 h sin actividad (spec 01 §5, H-2, CA-9).
// [PROVISIONAL P-07, P-33] Se cuenta desde la última actividad en la página, no desde el último cambio del carrito.
// El carrito vive en la base y este módulo no lo toca (RN-08).
import { useEffect, useRef } from 'react'

export const LIMITE_INACTIVIDAD_MS = 60 * 60_000
/** Compartida entre pestañas: la actividad en una mantiene abiertas las demás. */
export const CLAVE_ULTIMA_ACTIVIDAD = 'acceso.ultimaActividad'
const REVISAR_CADA_MS = 60_000
/** No se escribe en localStorage en cada movimiento: basta una marca cada pocos segundos. */
const ESCRIBIR_CADA_MS = 5_000
const EVENTOS_DE_ACTIVIDAD = ['pointerdown', 'keydown', 'scroll', 'touchstart'] as const

/**
 * La más reciente entre la marca guardada y el inicio de sesión. Así, entrar de nuevo
 * no se cierra al instante por una marca vieja que dejó otra sesión en este navegador.
 */
export function ultimaActividad(guardada: string | null, inicioSesion: string | null | undefined): number | null {
  const valores = [guardada ? Number(guardada) : NaN, inicioSesion ? Date.parse(inicioSesion) : NaN].filter(Number.isFinite)
  return valores.length > 0 ? Math.max(...valores) : null
}

export function inactivo(ultima: number | null, ahora: number, limite = LIMITE_INACTIVIDAD_MS): boolean {
  return ultima !== null && ahora - ultima >= limite
}

function leer(): string | null {
  try {
    return localStorage.getItem(CLAVE_ULTIMA_ACTIVIDAD)
  } catch {
    return null
  }
}

function guardar(momento: number) {
  try {
    localStorage.setItem(CLAVE_ULTIMA_ACTIVIDAD, String(momento))
  } catch {
    // Sin localStorage (modo privado estricto) se usa solo la marca en memoria de esta pestaña.
  }
}

interface OpcionesCierre {
  /** true si hay una sesión real abierta. */
  activa: boolean
  /** `user.last_sign_in_at` de Supabase. */
  inicioSesion: string | null | undefined
  alCerrar: () => Promise<void> | void
}

export function useCierrePorInactividad({ activa, inicioSesion, alCerrar }: OpcionesCierre) {
  const cerrar = useRef(alCerrar)
  useEffect(() => {
    cerrar.current = alCerrar
  }, [alCerrar])

  useEffect(() => {
    if (!activa) return
    let cerrado = false
    let ultimaEscritura = 0
    // Copia en memoria de la actividad de esta pestaña: sirve aunque localStorage falle.
    let enMemoria = 0

    // Se revisa antes de registrar: volver tras más de 1 h cierra, no cuenta como actividad nueva.
    const revisar = () => {
      const ultima = Math.max(ultimaActividad(leer(), inicioSesion) ?? 0, enMemoria) || null
      if (!cerrado && inactivo(ultima, Date.now())) {
        cerrado = true
        void cerrar.current()
      }
      return cerrado
    }
    const registrar = () => {
      if (revisar()) return
      const ahora = Date.now()
      enMemoria = ahora
      if (ahora - ultimaEscritura < ESCRIBIR_CADA_MS) return
      ultimaEscritura = ahora
      guardar(ahora)
    }
    const alCambiarVisibilidad = () => {
      if (document.visibilityState === 'visible') registrar()
    }

    registrar()
    for (const evento of EVENTOS_DE_ACTIVIDAD) window.addEventListener(evento, registrar, { passive: true, capture: true })
    document.addEventListener('visibilitychange', alCambiarVisibilidad)
    const intervalo = window.setInterval(revisar, REVISAR_CADA_MS)
    return () => {
      for (const evento of EVENTOS_DE_ACTIVIDAD) window.removeEventListener(evento, registrar, { capture: true })
      document.removeEventListener('visibilitychange', alCambiarVisibilidad)
      window.clearInterval(intervalo)
    }
  }, [activa, inicioSesion])
}
