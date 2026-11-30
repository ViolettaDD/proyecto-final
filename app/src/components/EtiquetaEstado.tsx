import type { CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { SUFIJO_TOKEN_ESTADO, type EstadoReserva, type MarcaConflicto } from '../lib/estados'
import estilos from './EtiquetaEstado.module.css'

export interface EtiquetaEstadoProps {
  /** Uno de los 8 estados de RN-35, o la marca "conflicto" (RN-36, solo admin). */
  estado: EstadoReserva | MarcaConflicto
}

/**
 * Pastilla de estado (DESIGN.md §7). Siempre con el nombre EXACTO del estado (nunca solo color)
 * y los colores de tokens.css (--estado-<x>-texto / --estado-<x>-fondo).
 */
export function EtiquetaEstado({ estado }: EtiquetaEstadoProps) {
  const { t } = useTranslation('common')
  const sufijo = SUFIJO_TOKEN_ESTADO[estado]
  const estilo = {
    '--etiqueta-texto': `var(--estado-${sufijo}-texto)`,
    '--etiqueta-fondo': `var(--estado-${sufijo}-fondo)`,
  } as CSSProperties
  return (
    <span className={estilos.etiqueta} style={estilo} data-estado={estado}>
      <span className={estilos.punto} aria-hidden="true" />
      {t(`estados.reserva.${estado}`)}
    </span>
  )
}
