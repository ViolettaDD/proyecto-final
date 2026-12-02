import { INICIO_POR_ROL, RUTA_ACCESO } from '../../app/tipos'
import type { Rol } from '../../lib/estados'

/** A dónde ir al entrar: la ruta de la que venía (solo rutas internas) o el inicio de su rol. */
export function destinoTrasEntrar(rol: Rol, desde: string | null | undefined): string {
  const interna = typeof desde === 'string' && desde.startsWith('/') && !desde.startsWith('//')
  if (!interna || desde === RUTA_ACCESO || desde.startsWith(`${RUTA_ACCESO}?`)) return INICIO_POR_ROL[rol]
  return desde
}
