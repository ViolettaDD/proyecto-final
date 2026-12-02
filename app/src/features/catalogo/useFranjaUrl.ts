// Carril B. Lee la franja de la URL (?inicio&fin) y la cambia sin perder los demás parámetros.
import { useCallback } from 'react'
import { useSearchParams } from 'react-router'
import { leerFranja, type Franja } from './fechaUrl'

/** Franja de la URL y cómo cambiarla sin perder los demás parámetros. */
export function useFranjaUrl(): [Franja | null, (f: Franja) => void] {
  const [params, setParams] = useSearchParams()
  const franja = leerFranja(params)
  const cambiar = useCallback(
    (f: Franja) => {
      setParams(
        (previos) => {
          const nuevos = new URLSearchParams(previos)
          nuevos.set('inicio', f.inicio.toISOString())
          nuevos.set('fin', f.fin.toISOString())
          return nuevos
        },
        { replace: true },
      )
    },
    [setParams],
  )
  return [franja, cambiar]
}
