// Carril B. Carga datos y expone cargando / error / listo con "Reintentar" (DESIGN.md §7).
// Propuesta para mover a lo compartido (lib/) si otro carril la necesita.
import { useCallback, useEffect, useRef, useState } from 'react'

export type EstadoCarga<T> =
  | { estado: 'cargando'; datos: null }
  | { estado: 'error'; datos: null }
  | { estado: 'listo'; datos: T }

type Resultado<T> = { id: string; ok: true; datos: T } | { id: string; ok: false }

/** `clave` identifica qué se carga: si cambia, se vuelve a cargar. */
export function useCarga<T>(clave: string, cargar: () => Promise<T>): EstadoCarga<T> & { reintentar: () => void } {
  const [intento, setIntento] = useState(0)
  const [resultado, setResultado] = useState<Resultado<T> | null>(null)
  const cargarRef = useRef(cargar)
  useEffect(() => {
    cargarRef.current = cargar
  })
  const id = `${clave}#${intento}`

  useEffect(() => {
    let activo = true
    cargarRef.current().then(
      (datos) => {
        if (activo) setResultado({ id, ok: true, datos })
      },
      () => {
        if (activo) setResultado({ id, ok: false })
      },
    )
    return () => {
      activo = false
    }
  }, [id])

  const reintentar = useCallback(() => setIntento((n) => n + 1), [])
  if (!resultado || resultado.id !== id) return { estado: 'cargando', datos: null, reintentar }
  return resultado.ok ? { estado: 'listo', datos: resultado.datos, reintentar } : { estado: 'error', datos: null, reintentar }
}
