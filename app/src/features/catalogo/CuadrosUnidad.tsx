// Carril B. "Selecciona una unidad" (DESIGN.md §7, RN-12): cuadros de 72 × 56 px, blancos, con el
// número grande y el estado chiquito, borde y texto del color del estado. Ocupado y Mantenimiento no se
// pueden tocar (RN-25). La elegida se rellena de verde, con texto blanco y un check.
import { useTranslation } from 'react-i18next'
import type { EstadoVisible } from './estadoArticulo'
import { IconoCheck } from './Iconos'
import estilos from './CuadrosUnidad.module.css'

export interface CuadroUnidad {
  id: number
  numero: string
  estado: EstadoVisible
}

export interface CuadrosUnidadProps {
  unidades: readonly CuadroUnidad[]
  nombreEquipo: string
  elegida: number | null
  onElegir: (id: number) => void
}

export function CuadrosUnidad({ unidades, nombreEquipo, elegida, onElegir }: CuadrosUnidadProps) {
  const { t } = useTranslation(['catalogo', 'common'])
  return (
    <fieldset className={estilos.grupo}>
      <legend className={estilos.leyenda}>{t('catalogo:detalle.seleccionaUnidad')}</legend>
      <div className={estilos.cuadros}>
        {unidades.map((u) => {
          const estadoTexto = t(`common:estados.unidad.${u.estado}`)
          const esElegida = elegida === u.id
          return (
            <button
              key={u.id}
              type="button"
              className={`${estilos.cuadro} ${estilos[u.estado]}`}
              disabled={u.estado !== 'available'}
              aria-pressed={esElegida}
              aria-label={`${t('catalogo:detalle.unidad', { nombre: nombreEquipo, numero: u.numero })}, ${estadoTexto}`}
              onClick={() => onElegir(u.id)}
            >
              {esElegida && (
                <span className={estilos.check}>
                  <IconoCheck />
                </span>
              )}
              <span className={estilos.numero}>{u.numero}</span>
              <span className={estilos.estado}>{esElegida ? t('catalogo:detalle.elegida') : estadoTexto}</span>
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}
