// Carril B. Etiqueta sólida de estado de unidad (DESIGN.md §4 "Estados de una unidad"):
// fondo del color del estado con texto blanco, y siempre el nombre (nunca solo color, §10).
// Dañado y Extraviado (solo admin, RN-38) usan el rojo de Ocupado.
// Propuesta para mover a lo compartido (components/) junto a EtiquetaEstado.
import { useTranslation } from 'react-i18next'
import type { EstadoUnidad } from '../../lib/estados'
import estilos from './EtiquetaUnidad.module.css'

export function EtiquetaUnidad({ estado }: { estado: EstadoUnidad }) {
  const { t } = useTranslation('common')
  return (
    <span className={`${estilos.etiqueta} ${estilos[estado]}`} data-estado={estado}>
      <span className={estilos.punto} aria-hidden="true" />
      {t(`estados.unidad.${estado}`)}
    </span>
  )
}
