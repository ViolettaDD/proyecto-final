// Carril B, 2.ª tarea (spec 02b CA-4 y CA-8). Una reserva en Hoy: la fila abre el detalle y,
// fuera del enlace, el botón registra el retiro o la devolución (con confirmación si bloquea).
import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Boton } from '../../components/Boton'
import { EtiquetaEstado } from '../../components/EtiquetaEstado'
import { Icono } from '../../components/Icono'
import type { EstadoReserva } from '../../lib/estados'
import { diaRelativo, formatearCodigoReserva, formatearDuracion, formatearFechaCorta, formatearHora } from '../../lib/fechas'
import { idiomaDe } from './formato'
import { ESTADO_DE_ACCION, devolucionBloquea, errorDeSolicitud, mensajeDeError, type SolicitudHoy } from './solicitudes'
import { cambiarEstado } from './solicitudesApi'
import estilos from './Hoy.module.css'

/** Si C responde esto, la fila ya no está al día: se recarga la lista (CA-6). */
const RECARGAR_TRAS = ['invalid_transition', 'not_found', 'expired']

interface Props {
  solicitud: SolicitudHoy
  /** Retiros muestran la hora de inicio; Devoluciones, la de fin. */
  panel: 'retiros' | 'devoluciones'
  ahora: Date
  error?: string
  onHecho: (s: SolicitudHoy, estado: EstadoReserva) => void
  onError: (s: SolicitudHoy, mensaje: string, recargar: boolean) => void
}

export function FilaHoy({ solicitud: s, panel, ahora, error, onHecho, onError }: Props) {
  const { t, i18n } = useTranslation(['catalogo', 'common'])
  const idioma = idiomaDe(i18n.language)
  const accion = panel === 'retiros' ? 'retiro' : 'devolucion'
  const bloquea = accion === 'devolucion' && devolucionBloquea(s, ahora)
  const [confirmando, setConfirmando] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const enCurso = useRef(false) // sin doble toque (DESIGN.md §7)
  const cajaBoton = useRef<HTMLDivElement>(null)

  const momento = new Date(panel === 'retiros' ? s.starts_at : s.ends_at)
  const hora =
    diaRelativo(momento, ahora) === 'hoy'
      ? formatearHora(momento)
      : `${formatearFechaCorta(momento, idioma)} ${formatearHora(momento)}`

  async function ejecutar() {
    if (enCurso.current) return
    enCurso.current = true
    setGuardando(true)
    const estado = ESTADO_DE_ACCION[accion]
    try {
      await cambiarEstado(s.id, estado)
      onHecho(s, estado)
    } catch (e) {
      const err = errorDeSolicitud(e)
      onError(s, mensajeDeError(err, t, (c) => i18n.exists(c)), RECARGAR_TRAS.includes(err.codigo))
    } finally {
      enCurso.current = false
      setGuardando(false)
      setConfirmando(false)
    }
  }

  function volver() {
    setConfirmando(false)
    // Tras volver a pintar el botón de la fila, el foco regresa a él.
    requestAnimationFrame(() => cajaBoton.current?.querySelector('button')?.focus())
  }

  return (
    <li className={estilos.fila}>
      <Link to={`/admin/solicitudes/${s.id}`} className={estilos.enlace}>
        <span className={estilos.lineaTitulo}>
          <span className={`numeros ${estilos.hora}`}>{hora}</span>
          <strong className="numeros">{formatearCodigoReserva(s.code)}</strong>
          <EtiquetaEstado estado={s.status} />
        </span>
        <span className={`numeros ${estilos.secundario}`}>
          {s.full_name || s.email} · {t('catalogo:admin.articulos', { count: s.items_count })}
        </span>
      </Link>
      {bloquea && (
        <p className={estilos.atraso}>
          {t('catalogo:admin.frases.overdue', {
            duracion: formatearDuracion((ahora.getTime() - new Date(s.ends_at).getTime()) / 60000),
          })}
        </p>
      )}
      {error && (
        <p className={estilos.error} role="alert">
          {error}
        </p>
      )}
      {confirmando ? (
        <div className={estilos.confirmar}>
          <Boton variante="principal" ancho cargando={guardando} textoCargando={t('catalogo:admin.acciones.guardando')} onClick={() => void ejecutar()}>
            {t('catalogo:admin.confirmar.siDevolucion')}
          </Boton>
          <Boton variante="secundario" ancho autoFocus disabled={guardando} onClick={volver}>
            {t('catalogo:admin.confirmar.volver')}
          </Boton>
        </div>
      ) : (
        <div ref={cajaBoton}>
          <Boton
            variante="principal"
            ancho
            cargando={guardando}
            textoCargando={t('catalogo:admin.acciones.guardando')}
            onClick={() => (bloquea ? setConfirmando(true) : void ejecutar())}
          >
            <span className={estilos.conIcono}>
              <Icono nombre={accion === 'retiro' ? 'output' : 'input'} tamano={20} />
              {t(`catalogo:admin.acciones.${accion}`)}
            </span>
          </Boton>
        </div>
      )}
    </li>
  )
}
