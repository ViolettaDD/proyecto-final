// Carril C. Campana (DESIGN.md §7, P-44): el último cambio de cada reserva. Sin push ni marcas de leído.
import { Link, useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { useSession } from '../../app/AuthProvider'
import { Cargando, ErrorPantalla, Vacio } from '../../components/EstadosPantalla'
import { EtiquetaEstado } from '../../components/EtiquetaEstado'
import { formatearCodigoReserva, formatearFechaCorta, formatearHora } from '../../lib/fechas'
import { idiomaDe } from '../catalogo/formato'
import { useCarga } from '../catalogo/useCarga'
import { cargarMisReservas } from './api'
import { Icono } from './Iconos'
import estilos from './Reservas.module.css'

export function PaginaAvisos() {
  const { t, i18n } = useTranslation('reservas')
  const navegar = useNavigate()
  const usuarioId = useSession().usuario?.id ?? ''
  const carga = useCarga(`avisos-${usuarioId}`, () => cargarMisReservas(usuarioId))
  const avisos =
    carga.estado === 'listo'
      ? [...carga.datos].sort((a, b) => Date.parse(b.status_changed_at) - Date.parse(a.status_changed_at)).slice(0, 20)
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
        {avisos.map((r) => {
          const fecha = new Date(r.status_changed_at)
          return (
            <li key={r.id}>
              <Link className={estilos.tarjetaReserva} to={`/reservas/${r.id}`}>
                <span className={estilos.textoTarjeta}>
                  <span className={`numeros ${estilos.codigo}`}>{formatearCodigoReserva(r.code)}</span>
                  <time className={estilos.secundario} dateTime={r.status_changed_at}>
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
