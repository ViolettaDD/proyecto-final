// Carril C. Detalle de una reserva propia (DESIGN.md §7 y §8). La nota interna del admin no se consulta aquí:
// está en otra tabla que la RLS no le muestra al estudiante.
import { useEffect, useState } from 'react'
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
        (carga.datos ? <Contenido detalle={carga.datos} recargar={carga.reintentar} /> : <NoExisteReserva />)}
    </div>
  )
}

function Contenido({ detalle, recargar }: { detalle: DetalleReserva; recargar: () => void }) {
  const { t, i18n } = useTranslation('reservas')
  const idioma = idiomaDe(i18n.resolvedLanguage)
  const navegar = useNavigate()
  const { perfil, usuario } = useSession()
  const [confirmando, setConfirmando] = useState(false)
  const [motivo, setMotivo] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState<CodigoError | null>(null)
  const { reserva, minutosParaCancelar, minutosDeTolerancia } = detalle
  const momento = (iso: string) => `${formatearFechaCorta(new Date(iso), idioma)}, ${formatearHora(new Date(iso))}`
  const codigo = formatearCodigoReserva(reserva.code)
  // La hora avanza con la página abierta: el botón se desactiva solo al llegar al límite.
  const [ahora, setAhora] = useState(() => new Date())
  useEffect(() => {
    const id = window.setInterval(() => setAhora(new Date()), 15_000)
    return () => window.clearInterval(id)
  }, [])
  const porCancelar = puedeTransicionar(reserva.status, 'cancelled')
  const cancelable = puedeCancelar(reserva, minutosParaCancelar, ahora)
  const terminada = ['declined', 'cancelled', 'not_picked_up', 'completed'].includes(reserva.status)

  const cancelar = async () => {
    setOcupado(true)
    setError(null)
    try {
      await cancelarReserva(reserva.id, motivo.trim())
      recargar()
    } catch (e) {
      setError(codigoDeError(e))
      setOcupado(false)
      setConfirmando(false)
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
      <header className={estilos.entre}>
        <h1 className="numeros">{codigo}</h1>
        <EtiquetaEstado estado={reserva.status} />
      </header>
      <p className={estilos.mensajeEstado} data-estado={reserva.status} role="status">
        {t(reserva.status === 'cancelled' && reserva.cancelled_by === 'admin' ? 'frases.cancelled_admin' : `frases.${reserva.status}`, {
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

          {error && <p className={estilos.mensajeError} role="alert">{t(`errores.${error}`)}</p>}
          {porCancelar && !(cancelable && confirmando) && (
            <>
              <Boton
                variante="peligro"
                ancho
                disabled={!cancelable}
                motivoDesactivado={t('errores.too_late_to_cancel')}
                onClick={() => setConfirmando(true)}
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
          {cancelable && confirmando && (
            <div className={estilos.confirmar} role="group" aria-label={t('detalle.confirmar', { codigo })}>
              <label className={estilos.campoNota}>
                <span>{t('detalle.porQue')}</span>
                <textarea rows={3} maxLength={280} required autoFocus value={motivo} onChange={(e) => setMotivo(e.target.value)} />
                <span className="numeros">{motivo.length}/280</span>
              </label>
              <p>{t('detalle.confirmar', { codigo })}</p>
              <div className={estilos.botones}>
                <Boton
                  variante="peligro"
                  cargando={ocupado}
                  textoCargando={t('detalle.cancelando')}
                  disabled={motivo.trim() === ''}
                  motivoDesactivado={t('errores.reason_required')}
                  onClick={() => void cancelar()}>
                  {t('detalle.siCancelar')}
                </Boton>
                <Boton variante="texto" disabled={ocupado} onClick={() => setConfirmando(false)}>{t('no')}</Boton>
              </div>
            </div>
          )}
          {terminada && (
            <Boton variante="secundario" ancho cargando={ocupado} onClick={() => void repetir()}>{t('detalle.repetir')}</Boton>
          )}
        </aside>
      </div>
    </>
  )
}
