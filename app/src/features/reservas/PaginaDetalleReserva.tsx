// Carril C. Detalle de una reserva propia (DESIGN.md §7 y §8). La nota interna del admin no se consulta aquí:
// está en otra tabla que la RLS no le muestra al estudiante.
import { useEffect, useId, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { useSession } from '../../app/AuthProvider'
import { Boton } from '../../components/Boton'
import { Cargando, ErrorPantalla } from '../../components/EstadosPantalla'
import { EtiquetaEstado } from '../../components/EtiquetaEstado'
import { puedeTransicionar } from '../../lib/estados'
import { formatearCodigoReserva, formatearFechaCorta, formatearHora } from '../../lib/fechas'
import { idiomaDe } from '../catalogo/formato'
import { IconoEquis } from '../catalogo/Iconos'
import { cancelarReserva, type DetalleReserva } from './api'
import { cambiarCarrito, sumarItem } from './carrito'
import { codigoDeError, type CodigoError } from './errores'
import { Icono } from './Iconos'
import { ListaArticulos } from './ListaArticulos'
import { NoExisteReserva } from './NoExisteReserva'
import { limiteCancelar, puedeCancelar, tieneComprobante } from './reglas'
import { contarArticulos, type ItemCarrito } from './tipos'
import { useReserva } from './useReserva'
import estilos from './Reservas.module.css'

export function PaginaDetalleReserva() {
  const { t } = useTranslation('reservas')
  const carga = useReserva()
  return (
    <div className={estilos.pagina}>
      <Link className={estilos.volver} to="/reservas">
        <span aria-hidden="true">←</span> {t('mis.titulo')}
      </Link>
      {carga.estado === 'cargando' && <Cargando tarjetas={2} />}
      {carga.estado === 'error' && <ErrorPantalla mensaje={t('detalle.error')} onReintentar={carga.reintentar} />}
      {carga.estado === 'listo' &&
        (carga.datos ? <Contenido key={carga.datos.reserva.id} detalle={carga.datos} /> : <NoExisteReserva />)}
    </div>
  )
}

function Contenido({ detalle }: { detalle: DetalleReserva }) {
  const { t, i18n } = useTranslation('reservas')
  const idioma = idiomaDe(i18n.resolvedLanguage)
  const navegar = useNavigate()
  const { perfil, usuario } = useSession()
  const modal = useRef<HTMLDialogElement>(null)
  const tituloModal = useId()
  const tituloReserva = useRef<HTMLHeadingElement>(null)
  const botonAbrir = useRef<HTMLButtonElement>(null)
  const avisoModal = useRef<HTMLParagraphElement>(null)
  const avisoFuera = useRef<HTMLParagraphElement>(null)
  const [cancelada, setCancelada] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const [modalAbierto, setModalAbierto] = useState(false)
  // Si la reserva ya cambió o no existe, reintentar daría el mismo error: se deja de ofrecer.
  const [sinReintento, setSinReintento] = useState(false)
  const [error, setError] = useState<CodigoError | null>(null)
  const { minutosParaCancelar, minutosDeTolerancia } = detalle
  const reserva = cancelada
    ? { ...detalle.reserva, status: 'cancelled' as const, cancelled_by: 'student' as const }
    : detalle.reserva
  const momento = (iso: string) => `${formatearFechaCorta(new Date(iso), idioma)}, ${formatearHora(new Date(iso))}`
  const codigo = formatearCodigoReserva(reserva.code)
  // La hora avanza con la página abierta: el botón se desactiva solo al llegar al límite.
  const [ahora, setAhora] = useState(() => new Date())
  useEffect(() => {
    const id = window.setInterval(() => setAhora(new Date()), 15_000)
    return () => window.clearInterval(id)
  }, [])
  useEffect(() => {
    if (cancelada) tituloReserva.current?.focus()
  }, [cancelada])
  // Tras un error, el foco va al aviso: dentro del modal si sigue abierto, si no al de la página.
  useEffect(() => {
    if (!error || ocupado) return
    ;(modalAbierto ? avisoModal : avisoFuera).current?.focus()
  }, [error, ocupado, modalAbierto])
  const porCancelar = puedeTransicionar(reserva.status, 'cancelled')
  const cancelable = puedeCancelar(reserva, minutosParaCancelar, ahora) && !sinReintento
  const terminada = ['declined', 'cancelled', 'not_picked_up', 'completed'].includes(reserva.status)

  const cancelar = async () => {
    if (ocupado || !cancelable) return
    setOcupado(true)
    setError(null)
    try {
      await cancelarReserva(reserva.id)
      modal.current?.close()
      setCancelada(true)
    } catch (e) {
      const codigo = codigoDeError(e)
      setError(codigo)
      setAhora(new Date())
      // Solo un fallo de conexión se reintenta en el modal; los demás se avisan en la página.
      if (codigo !== 'generico') {
        setSinReintento(true)
        modal.current?.close()
      }
    } finally {
      setOcupado(false)
    }
  }

  const repetir = async () => {
    setOcupado(true)
    setError(null)
    const items = reserva.articulos.map((a): ItemCarrito => {
      if (a.asset_id !== null) return { kind: 'asset', id: a.asset_id, quantity: 1 }
      if (a.stock_item_id !== null) return { kind: 'stock_item', id: a.stock_item_id, quantity: a.quantity }
      return { kind: 'kit', id: a.kit_id ?? 0, quantity: 1 }
    })
    try {
      await cambiarCarrito((c) => ({ ...c, items: items.reduce(sumarItem, c.items) }))
      await navegar('/carrito')
    } catch {
      setError('generico')
      setOcupado(false)
    }
  }

  return (
    <>
      <header className={estilos.cabeceraPagina}>
        <h1 className="numeros" ref={tituloReserva} tabIndex={-1}>{codigo}</h1>
        <EtiquetaEstado estado={reserva.status} />
      </header>
      <p className={estilos.mensajeEstado} data-estado={reserva.status} data-exito={cancelada || undefined} role="status">
        {cancelada ? t('detalle.cancelacionExitosa') : t(reserva.status === 'cancelled' && reserva.cancelled_by === 'admin' ? 'frases.cancelled_admin' : `frases.${reserva.status}`, {
          retiro: momento(reserva.starts_at),
          devolucion: momento(reserva.ends_at),
          devuelta: reserva.returned_at ? momento(reserva.returned_at) : '',
          minutos: minutosDeTolerancia,
        })}
      </p>

      <div className={estilos.dosColumnas}>
        <details className={estilos.caja} open>
          <summary className={estilos.desplegable}>
            {t('detalle.articulos', { total: contarArticulos(reserva.articulos) })}
          </summary>
          <ListaArticulos articulos={reserva.articulos} />
        </details>

        <aside className={estilos.resumen} aria-label={t('detalle.datos')}>
          <h2>{t('detalle.datos')}</h2>
          <dl className={estilos.datos}>
            <div><dt>{t('estudiante')}</dt><dd>{perfil?.nombre}</dd></div>
            <div><dt>{t('correo')}</dt><dd>{perfil?.correo ?? usuario?.email}</dd></div>
            <div><dt>{t('detalle.solicitada')}</dt><dd className="numeros">{momento(reserva.created_at)}</dd></div>
            <div><dt>{t('retiro')}</dt><dd className="numeros">{momento(reserva.starts_at)}</dd></div>
            <div><dt>{t('devolucion')}</dt><dd className="numeros">{momento(reserva.ends_at)}</dd></div>
            {reserva.cancel_reason && <div><dt>{t('detalle.motivo')}</dt><dd>{reserva.cancel_reason}</dd></div>}
            {reserva.student_note && <div><dt>{t('nota.tuya')}</dt><dd>{reserva.student_note}</dd></div>}
          </dl>

          {tieneComprobante(reserva) && (
            <Link className={estilos.enlaceComprobante} to={`/reservas/${reserva.id}/comprobante`}>
              <Icono nombre="codigo" />
              <span>{t('comprobante.titulo')}</span>
              <Icono nombre="descargar" />
            </Link>
          )}

          {error && !modalAbierto && (
            <p className={estilos.mensajeError} role="alert" ref={avisoFuera} tabIndex={-1}>{t(`errores.${error}`)}</p>
          )}
          {porCancelar && (
            <>
              <Boton
                variante="peligro"
                ancho
                disabled={!cancelable}
                motivoDesactivado={sinReintento ? undefined : t('errores.too_late_to_cancel')}
                aria-haspopup="dialog"
                onClick={(evento) => {
                  botonAbrir.current = evento.currentTarget
                  setError(null)
                  setModalAbierto(true)
                  modal.current?.showModal()
                }}
              >
                <span className={estilos.conIcono}><IconoEquis />{t('detalle.cancelar')}</span>
              </Boton>
              {cancelable && (
                <p className={estilos.secundario}>
                  {t('detalle.limite', { hora: momento(limiteCancelar(reserva, minutosParaCancelar).toISOString()) })}
                </p>
              )}
            </>
          )}
          {terminada && (
            <Boton variante="secundario" ancho cargando={ocupado} onClick={() => void repetir()}>{t('detalle.repetir')}</Boton>
          )}
        </aside>
      </div>
      {/* [PROVISIONAL P-46] Una sola confirmación para cancelar. */}
      <dialog
        ref={modal}
        className={estilos.modalCancelacion}
        aria-labelledby={tituloModal}
        onCancel={(evento) => { if (ocupado) evento.preventDefault() }}
        onClose={() => {
          setModalAbierto(false)
          // Un fallo de conexión ya mostrado en el modal se descarta al cerrarlo; los demás errores siguen en la página.
          setError((previo) => (previo === 'generico' && !ocupado ? null : previo))
          // Al cancelar con éxito el foco va al título; si no, vuelve al botón que abrió el modal.
          if (botonAbrir.current && !botonAbrir.current.disabled) botonAbrir.current.focus()
        }}
      >
        <h2 id={tituloModal}>{t('detalle.confirmar')}</h2>
        {error && modalAbierto && (
          <p className={estilos.mensajeError} role="alert" ref={avisoModal} tabIndex={-1}>{t(`errores.${error}`)}</p>
        )}
        <div className={estilos.botones}>
          <Boton variante="secundario" disabled={ocupado} onClick={() => modal.current?.close()}>
            {t('detalle.volverCancelacion')}
          </Boton>
          <Boton
            variante="peligro"
            cargando={ocupado}
            textoCargando={t('detalle.cancelando')}
            disabled={!cancelable}
            motivoDesactivado={t('errores.too_late_to_cancel')}
            onClick={() => void cancelar()}
          >
            {t('detalle.cancelar')}
          </Boton>
        </div>
      </dialog>
    </>
  )
}
