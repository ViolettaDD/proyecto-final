// La fecha viaja en la URL (contrato de B). Las rutas sin fecha (Reservas, Perfil, Carrito) la perderían:
// aquí se recuerda la última de esta pestaña para que el menú la devuelva a Inicio y Explorar.
import { useEffect } from 'react'
import { useSearchParams } from 'react-router'
import { leerFranja, type Franja } from '../features/catalogo/fechaUrl'

const CLAVE = 'ultima-franja'

export function useUltimaFranja(): Franja | null {
  const [params] = useSearchParams()
  const deUrl = leerFranja(params)
  const texto = deUrl
    ? new URLSearchParams({ inicio: deUrl.inicio.toISOString(), fin: deUrl.fin.toISOString() }).toString()
    : null
  useEffect(() => {
    if (texto) sessionStorage.setItem(CLAVE, texto)
  }, [texto])
  const franja = deUrl ?? leerFranja(new URLSearchParams(sessionStorage.getItem(CLAVE) ?? ''))
  return franja && franja.inicio > new Date() ? franja : null
}
