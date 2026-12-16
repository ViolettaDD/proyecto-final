// Carril C. Mis reservas (DESIGN.md §7): Futuras, En curso y Pasadas. Rechazadas y canceladas quedan en el historial.
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { useSession } from '../../app/AuthProvider'
import { Cargando, ErrorPantalla, Vacio } from '../../components/EstadosPantalla'
import { EtiquetaEstado } from '../../components/EtiquetaEstado'
import { formatearCodigoReserva, formatearRangoFechas } from '../../lib/fechas'
import { idiomaDe } from '../catalogo/formato'
import { useCarga } from '../catalogo/useCarga'
import { cargarMisReservas } from './api'
import { FotoArticulo } from './FotoArticulo'
import { Icono } from './Iconos'
import { PESTANAS, reservasDe, type Pestana } from './reglas'
import { contarArticulos } from './tipos'
import estilos from './Reservas.module.css'

export function PaginaMisReservas() {
  const { t, i18n } = useTranslation('reservas')
  const idioma = idiomaDe(i18n.resolvedLanguage)
  const navegar = useNavigate()
  const usuarioId = useSession().usuario?.id ?? ''
  const [params, setParams] = useSearchParams()
  const pestana: Pestana = PESTANAS.find((p) => p === params.get('ver')) ?? 'futuras'
  const carga = useCarga(`mis-reservas-${usuarioId}`, () => cargarMisReservas(usuarioId))
  const reservas = carga.estado === 'listo' ? carga.datos : []
  const visibles = reservasDe(pestana, reservas)

  return (
    <div className={estilos.pagina}>
      <header className={estilos.cabeceraPagina}>
        <h1>{t('mis.titulo')}</h1>
      </header>
      <div className={estilos.pestanas} role="group" aria-label={t('mis.titulo')}>
        {PESTANAS.map((p) => (
          <button key={p} type="button" className={estilos.pestana} aria-pressed={p === pestana}
            onClick={() => setParams({ ver: p }, { replace: true })}>
            {t(`mis.${p}`)}
            {carga.estado === 'listo' && ` (${reservasDe(p, reservas).length})`}
          </button>
        ))}
      </div>
      {carga.estado === 'cargando' && <Cargando tarjetas={3} />}
      {carga.estado === 'error' && <ErrorPantalla mensaje={t('mis.error')} onReintentar={carga.reintentar} />}
      {carga.estado === 'listo' && visibles.length === 0 && (
        <Vacio
          icono={<Icono nombre="codigo" tamano={48} />}
          mensaje={t(reservas.length === 0 ? 'mis.vacio' : `mis.vacio_${pestana}`)}
          textoAccion={t('explorarEquipos')}
          onAccion={() => void navegar('/explorar')}
        />
      )}
      <ul className={estilos.lista}>
        {visibles.map((r) => (
          <li key={r.id}>
            <Link className={estilos.tarjetaReserva} data-estado={r.status} to={`/reservas/${r.id}`}>
              <span className={estilos.fotos}>
                {r.articulos.slice(0, 3).map((a) => (
                  <FotoArticulo key={a.id} foto={a.image_url} alt={a.name} />
                ))}
              </span>
              <span className={estilos.textoTarjeta}>
                <span className={`numeros ${estilos.codigo}`}>{formatearCodigoReserva(r.code)}</span>
                <span className={`numeros ${estilos.secundario}`}>
                  {formatearRangoFechas(new Date(r.starts_at), new Date(r.ends_at), idioma)} ·{' '}
                  {t('articulos', { count: contarArticulos(r.articulos) })}
                </span>
              </span>
              <span className={estilos.estadoTarjeta}><EtiquetaEstado estado={r.status} /></span>
              <span className={estilos.flecha} aria-hidden="true">›</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
