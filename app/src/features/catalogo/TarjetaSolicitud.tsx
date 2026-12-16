// Carril B, 2.ª tarea (spec 02b CA-2). Tarjeta de una solicitud en Solicitudes.
// Toda la tarjeta abre el detalle; el botón de acción (si hay) va fuera del enlace.
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { EtiquetaEstado } from '../../components/EtiquetaEstado'
import { Icono } from '../../components/Icono'
import { formatearCodigoReserva } from '../../lib/fechas'
import { formatearFranja, idiomaDe } from './formato'
import type { SolicitudAdmin } from './solicitudes'
import estilos from './Solicitudes.module.css'

interface Props {
  solicitud: SolicitudAdmin
  accion?: ReactNode
  /** Spec 02b CA-9: la que se ve a la derecha en la compu. */
  elegida?: boolean
  /** En la compu la tarjeta lleva "›" (abre el detalle a la derecha). */
  conFlecha?: boolean
}

export function TarjetaSolicitud({ solicitud: s, accion, elegida = false, conFlecha = false }: Props) {
  const { t, i18n } = useTranslation(['catalogo', 'common'])
  const franja = { inicio: new Date(s.starts_at), fin: new Date(s.ends_at) }
  return (
    <li className={`${estilos.tarjeta} ${elegida ? estilos.elegida : ''} ${conFlecha ? estilos.conFlecha : ''}`}>
      <Link to={`/admin/solicitudes/${s.id}`} className={estilos.enlaceTarjeta} aria-current={elegida ? 'true' : undefined}>
        <span className={estilos.filaTitulo}>
          <strong className="numeros">{formatearCodigoReserva(s.code)}</strong>
          <span className={estilos.etiquetas}>
            <EtiquetaEstado estado={s.status} />
            {s.has_conflict && <EtiquetaEstado estado="conflict" />}
          </span>
        </span>
        <span className={estilos.estudiante}>{s.full_name || s.email}</span>
        <span className={`numeros ${estilos.secundario}`}>
          {formatearFranja(franja, idiomaDe(i18n.language), t)} · {t('catalogo:admin.articulos', { count: s.items_count })}
        </span>
        {s.has_conflict && s.conflicts_with_code !== null && (
          <span className={estilos.conflicto}>
            {t('catalogo:admin.chocaCon', { codigo: formatearCodigoReserva(s.conflicts_with_code) })}
          </span>
        )}
      </Link>
      {conFlecha && <Icono nombre="chevron_right" className={estilos.flecha} />}
      {accion && <div className={estilos.accion}>{accion}</div>}
    </li>
  )
}
