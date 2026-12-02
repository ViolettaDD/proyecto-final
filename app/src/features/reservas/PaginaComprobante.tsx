// Carril C. Comprobante electrónico, solo de reservas aprobadas.
// El PRD lo dejaba para después (P-39); Ariana pidió incluirlo el 2 dic. Ver docs/specs/03-reservas/spec.md §7.
import { useState } from 'react'
import { Link, Navigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { useSession } from '../../app/AuthProvider'
import { Boton } from '../../components/Boton'
import { Cargando, ErrorPantalla } from '../../components/EstadosPantalla'
import { EtiquetaEstado } from '../../components/EtiquetaEstado'
import { formatearCodigoReserva, formatearFechaCompleta, formatearHora } from '../../lib/fechas'
import { idiomaDe } from '../catalogo/formato'
import { RUTA_LOGO, descargarComprobante } from './comprobantePdf'
import { NoExisteReserva } from './NoExisteReserva'
import { tieneComprobante } from './reglas'
import { contarArticulos, type SolicitudConArticulos } from './tipos'
import { useReserva } from './useReserva'
import estilos from './Reservas.module.css'

export function PaginaComprobante() {
  const { t } = useTranslation('reservas')
  const carga = useReserva()
  if (carga.estado === 'cargando') return <Cargando tarjetas={1} />
  if (carga.estado === 'error') return <ErrorPantalla mensaje={t('detalle.error')} onReintentar={carga.reintentar} />
  if (!carga.datos) return <NoExisteReserva />
  const { reserva } = carga.datos
  if (!tieneComprobante(reserva)) return <Navigate to={`/reservas/${reserva.id}`} replace />
  return <Contenido reserva={reserva} />
}

function Contenido({ reserva }: { reserva: SolicitudConArticulos }) {
  const { t, i18n } = useTranslation(['reservas', 'common'])
  const idioma = idiomaDe(i18n.resolvedLanguage)
  const { perfil, usuario } = useSession()
  const [estado, setEstado] = useState<'listo' | 'generando' | 'error'>('listo')
  const [conLogo, setConLogo] = useState(true)
  const codigo = formatearCodigoReserva(reserva.code)
  const momento = (iso: string | null) =>
    iso ? `${formatearFechaCompleta(new Date(iso), idioma)}, ${formatearHora(new Date(iso))}` : ''
  const datos: [string, string][] = [
    [t('enviada.codigo'), codigo],
    [t('estado'), t(`common:estados.reserva.${reserva.status}`)],
    [t('estudiante'), perfil?.nombre ?? ''],
    [t('correo'), perfil?.correo ?? usuario?.email ?? ''],
    [t('comprobante.aprobada'), momento(reserva.approved_at)],
    [t('retiro'), momento(reserva.starts_at)],
    [t('devolucion'), momento(reserva.ends_at)],
  ]
  const tituloArticulos = t('detalle.articulos', { total: contarArticulos(reserva.articulos) })
  const articulos = reserva.articulos.map(
    (a) => `${a.name} · ${a.unit_label ? t('unidad', { numero: a.unit_label }) : t('cantidad', { cantidad: a.quantity })}`,
  )

  const descargar = async () => {
    setEstado('generando')
    try {
      await descargarComprobante({
        archivo: `reserva-cocoa-R-${reserva.code}.pdf`,
        titulo: t('common:app.nombre'),
        subtitulo: t('comprobante.titulo'),
        datos, tituloArticulos, articulos,
        pie: t('comprobante.pie'),
      })
      setEstado('listo')
    } catch {
      setEstado('error')
    }
  }

  return (
    <div className={estilos.pagina}>
      <Link className={estilos.volver} to={`/reservas/${reserva.id}`}>
        <span aria-hidden="true">←</span> {t('comprobante.volver')}
      </Link>
      <article className={estilos.comprobante}>
        <header className={estilos.entre}>
          <div>
            {conLogo && <img className={estilos.logo} src={RUTA_LOGO} alt="USFQ" onError={() => setConLogo(false)} />}
            <p className={estilos.nombre}>{t('common:app.nombre')}</p>
            <h1>{t('comprobante.titulo')}</h1>
          </div>
          <EtiquetaEstado estado={reserva.status} />
        </header>
        <dl className={estilos.datos}>
          {datos.map(([etiqueta, valor]) => (
            <div key={etiqueta}><dt>{etiqueta}</dt><dd className="numeros">{valor}</dd></div>
          ))}
        </dl>
        <h2>{tituloArticulos}</h2>
        <ul className={estilos.reglas}>
          {articulos.map((a, i) => <li key={i}>{a}</li>)}
        </ul>
        <p className={estilos.secundario}>{t('comprobante.pie')}</p>
      </article>
      {estado === 'error' && <p className={estilos.mensajeError} role="alert">{t('comprobante.error')}</p>}
      <Boton variante="secundario" cargando={estado === 'generando'} textoCargando={t('comprobante.generando')} onClick={() => void descargar()}>
        {t('comprobante.descargar')}
      </Boton>
    </div>
  )
}
