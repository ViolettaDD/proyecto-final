// Carril C. Campana (DESIGN.md §7, P-44): el último cambio de cada reserva, de estado o de artículos (CA-10).
// Sin push ni marcas de leído.
import { Link, useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { useSession } from '../../app/AuthProvider'
import { Cargando, ErrorPantalla, Vacio } from '../../components/EstadosPantalla'
import { EtiquetaEstado } from '../../components/EtiquetaEstado'
import { formatearCodigoReserva, formatearFechaCorta, formatearHora } from '../../lib/fechas'
import { idiomaDe } from '../catalogo/formato'
import { useCarga } from '../catalogo/useCarga'
import { cargarCambiosDeArticulos, cargarMisReservas } from './api'
import { Icono } from './Iconos'
import estilos from './Reservas.module.css'

export function PaginaAvisos() {
  const { t, i18n } = useTranslation('reservas')
  const navegar = useNavigate()
  const usuarioId = useSession().usuario?.id ?? ''
  const carga = useCarga(`avisos-${usuarioId}`, async () => {
    const reservas = await cargarMisReservas(usuarioId)
    // Si los cambios de artículos no se pueden leer, la campana sigue con los cambios de estado.
    const cambios = await cargarCambiosDeArticulos(reservas.map((r) => r.id)).catch(() => new Map<number, string>())
    return [reservas, cambios] as const
  })
  // CA-10: el último cambio de cada reserva, de estado o de artículos (este solo si es posterior).
  const avisos =
    carga.estado === 'listo'
      ? carga.datos[0]
          .map((r) => {
            const articulos = carga.datos[1].get(r.id)
            const cambiaronArticulos = !!articulos && Date.parse(articulos) > Date.parse(r.status_changed_at)
            return { r, cambiaronArticulos, fecha: cambiaronArticulos && articulos ? articulos : r.status_changed_at }
          })
          .sort((a, b) => Date.parse(b.fecha) - Date.parse(a.fecha))
          .slice(0, 20)
      : []
  return (
    <div className={estilos.pagina}>
      <h1>{t('avisos.titulo')}</h1>
      {carga.estado === 'cargando' && <Cargando tarjetas={2} />}
      {carga.estado === 'error' && <ErrorPantalla mensaje={t('mis.error')} onReintentar={carga.reintentar} />}
      {carga.estado === 'listo' && avisos.length === 0 && (
        <Vacio icono={<Icono nombre="campana" tamano={48} />} mensaje={t('avisos.vacio')}
          textoAccion={t('explorarEquipos')} onAccion={() => void navegar('/explorar')} />
      )}
      <ul className={estilos.lista}>
        {avisos.map(({ r, cambiaronArticulos, fecha: cuando }) => {
          const fecha = new Date(cuando)
          return (
            <li key={r.id}>
              <Link className={estilos.tarjetaReserva} to={`/reservas/${r.id}`}>
                <span className={estilos.textoTarjeta}>
                  <span className={`numeros ${estilos.codigo}`}>{formatearCodigoReserva(r.code)}</span>
                  {cambiaronArticulos && <span>{t('avisos.articulosCambiados')}</span>}
                  <time className={estilos.secundario} dateTime={cuando}>
                    {formatearFechaCorta(fecha, idiomaDe(i18n.resolvedLanguage))}, {formatearHora(fecha)}
                  </time>
                </span>
                <EtiquetaEstado estado={r.status} />
                <span className={estilos.flecha} aria-hidden="true">›</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
