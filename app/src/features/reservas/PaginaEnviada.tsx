// Carril C. "Tu reserva está en espera de aprobación" (DESIGN.md §7, RN-27). Nunca dice aprobada.
import { Navigate, useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Boton } from '../../components/Boton'
import { Cargando, ErrorPantalla } from '../../components/EstadosPantalla'
import { EtiquetaEstado } from '../../components/EtiquetaEstado'
import { formatearCodigoReserva } from '../../lib/fechas'
import { formatearFranja, idiomaDe } from '../catalogo/formato'
import { Icono } from './Iconos'
import { NoExisteReserva } from './NoExisteReserva'
import { contarArticulos } from './tipos'
import { useReserva } from './useReserva'
import estilos from './Reservas.module.css'

export function PaginaEnviada() {
  const { t, i18n } = useTranslation('reservas')
  const navegar = useNavigate()
  const carga = useReserva()
  if (carga.estado === 'cargando') return <Cargando tarjetas={1} />
  if (carga.estado === 'error') return <ErrorPantalla mensaje={t('detalle.error')} onReintentar={carga.reintentar} />
  if (!carga.datos) return <NoExisteReserva />
  const { reserva } = carga.datos
  // Enlace viejo: si ya se respondió, esta pantalla mentiría.
  if (reserva.status !== 'pending') return <Navigate to={`/reservas/${reserva.id}`} replace />
  const franja = { inicio: new Date(reserva.starts_at), fin: new Date(reserva.ends_at) }
  return (
    <div className={estilos.enviada}>
      <span className={estilos.circulo}>
        <Icono nombre="reloj" tamano={48} />
      </span>
      <h1>{t('enviada.titulo')}</h1>
      <p>{t('enviada.texto')}</p>
      <dl className={estilos.datosEnviada}>
        <div><dt>{t('enviada.codigo')}</dt><dd className="numeros">{formatearCodigoReserva(reserva.code)}</dd></div>
        <div><dt>{t('periodo')}</dt><dd className="numeros">{formatearFranja(franja, idiomaDe(i18n.resolvedLanguage), t)}</dd></div>
        <div><dt>{t('enviada.articulos')}</dt><dd>{t('articulos', { count: contarArticulos(reserva.articulos) })}</dd></div>
        <div><dt>{t('estado')}</dt><dd><EtiquetaEstado estado={reserva.status} /></dd></div>
      </dl>
      <div className={estilos.botones}>
        <Boton variante="secundario" onClick={() => void navegar('/reservas')}>{t('enviada.verReservas')}</Boton>
        <Boton variante="texto" onClick={() => void navegar('/explorar')}>{t('enviada.explorarMas')}</Boton>
      </div>
    </div>
  )
}
