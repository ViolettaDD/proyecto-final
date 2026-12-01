import type { CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import type { EstadoCuenta } from '../../lib/estados'
import { formatearFechaCorta, type Idioma } from '../../lib/fechas'
import estilos from './EtiquetaCuenta.module.css'

/** DESIGN.md §4 "Estados de cuentas": activa = Aprobada, bloqueada = Atrasada, baja = Cancelada. */
const SUFIJO: Readonly<Record<EstadoCuenta, string>> = {
  active: 'aprobada',
  blocked: 'atrasada',
  deactivated: 'cancelada',
}

/** Etiqueta de cuenta con nombre (nunca solo color). Bloqueada SIEMPRE con fecha si la hay (§8). */
export function EtiquetaCuenta({ estado, bloqueadoHasta }: { estado: EstadoCuenta; bloqueadoHasta: string | null }) {
  const { t, i18n } = useTranslation(['acceso', 'common'])
  const idioma: Idioma = i18n.language === 'en' ? 'en' : 'es'
  const estilo = {
    '--etiqueta-texto': `var(--estado-${SUFIJO[estado]}-texto)`,
    '--etiqueta-fondo': `var(--estado-${SUFIJO[estado]}-fondo)`,
  } as CSSProperties
  const texto =
    estado === 'blocked' && bloqueadoHasta
      ? t('acceso:cuenta.bloqueadaHasta', { fecha: formatearFechaCorta(new Date(bloqueadoHasta), idioma) })
      : t(`common:estados.cuenta.${estado}`)
  return (
    <span className={estilos.etiqueta} style={estilo} data-estado={estado}>
      <span className={estilos.punto} aria-hidden="true" />
      {texto}
    </span>
  )
}
