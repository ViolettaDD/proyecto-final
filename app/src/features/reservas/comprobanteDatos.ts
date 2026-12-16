// Carril C. Datos del comprobante electrónico (spec 03 §7). Los usan el estudiante (PaginaComprobante)
// y el administrador (detalle de Solicitudes), así los dos PDF salen iguales.
import type { TFunction } from 'i18next'
import { formatearCodigoReserva, formatearFechaCompleta, formatearHora } from '../../lib/fechas'
import type { EstadoReserva } from '../../lib/estados'
import type { DatosComprobante } from './comprobantePdf'
import { contarArticulos } from './tipos'

export interface ReservaComprobante {
  code: number
  status: EstadoReserva
  approved_at: string | null
  starts_at: string
  ends_at: string
  articulos: readonly { name: string; unit_label: string | null; quantity: number }[]
}

/** `t` con los espacios de nombres reservas y common. */
export function armarComprobante(
  t: TFunction<['reservas', 'common']>,
  idioma: 'es' | 'en',
  r: ReservaComprobante,
  estudiante: { nombre: string; correo: string },
): DatosComprobante {
  const momento = (iso: string | null) =>
    iso ? `${formatearFechaCompleta(new Date(iso), idioma)}, ${formatearHora(new Date(iso))}` : ''
  return {
    archivo: `reserva-cocoa-R-${r.code}.pdf`,
    titulo: t('common:app.nombre'),
    subtitulo: t('reservas:comprobante.titulo'),
    datos: [
      [t('reservas:enviada.codigo'), formatearCodigoReserva(r.code)],
      [t('reservas:estado'), t(`common:estados.reserva.${r.status}`)],
      [t('reservas:estudiante'), estudiante.nombre],
      [t('reservas:correo'), estudiante.correo],
      [t('reservas:comprobante.aprobada'), momento(r.approved_at)],
      [t('reservas:retiro'), momento(r.starts_at)],
      [t('reservas:devolucion'), momento(r.ends_at)],
    ],
    tituloArticulos: t('reservas:detalle.articulos', { total: contarArticulos(r.articulos) }),
    articulos: r.articulos.map(
      (a) =>
        `${a.name} · ${a.unit_label ? t('reservas:unidad', { numero: a.unit_label }) : t('reservas:cantidad', { cantidad: a.quantity })}`,
    ),
    pie: t('reservas:comprobante.pie'),
  }
}
