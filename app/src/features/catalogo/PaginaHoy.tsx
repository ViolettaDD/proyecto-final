// Carril B, 2.ª tarea (spec 02b CA-4; RN-20, RN-22). Pantalla de entrada del admin: lo atrasado,
// lo que se retira hoy y lo que se devuelve hoy (en Guayaquil, según v_today_reservations de C).
import { useTranslation } from 'react-i18next'
import { Cargando, ErrorPantalla, Vacio } from '../../components/EstadosPantalla'
import { agruparHoy, type SolicitudHoy } from './solicitudes'
import { listarHoy } from './solicitudesApi'
import { TarjetaSolicitud } from './TarjetaSolicitud'
import { useCarga } from './useCarga'
import estilos from './Solicitudes.module.css'

type Grupo = 'atrasadas' | 'retiros' | 'devoluciones'
const HORA_DE: Record<Grupo, 'retiro' | 'devolucion'> = { atrasadas: 'devolucion', retiros: 'retiro', devoluciones: 'devolucion' }

export function PaginaHoy() {
  const { t } = useTranslation('catalogo')
  const carga = useCarga('hoy', listarHoy)

  return (
    <div className={estilos.pagina}>
      <h1>{t('marcador.hoy')}</h1>
      {carga.estado === 'cargando' && <Cargando tarjetas={3} />}
      {carga.estado === 'error' && <ErrorPantalla mensaje={t('admin.hoy.errorCarga')} onReintentar={carga.reintentar} />}
      {carga.estado === 'listo' && <Grupos solicitudes={carga.datos} />}
    </div>
  )
}

function Grupos({ solicitudes }: { solicitudes: SolicitudHoy[] }) {
  const { t } = useTranslation('catalogo')
  const grupos = agruparHoy(solicitudes)
  const orden: Grupo[] = ['atrasadas', 'retiros', 'devoluciones']
  const conAlgo = orden.filter((g) => grupos[g].length > 0)
  if (conAlgo.length === 0) return <Vacio mensaje={t('admin.hoy.vacio')} />
  return (
    <>
      {conAlgo.map((g) => (
        <section key={g} className={estilos.grupo} aria-labelledby={`hoy-${g}`}>
          <h2 id={`hoy-${g}`} className={estilos.tituloGrupo}>
            {t('admin.hoy.grupo', { nombre: t(`admin.hoy.${g}`), count: grupos[g].length })}
          </h2>
          <ul className={estilos.lista}>
            {grupos[g].map((s) => (
              <TarjetaSolicitud key={s.id} solicitud={s} hora={HORA_DE[g]} />
            ))}
          </ul>
        </section>
      ))}
    </>
  )
}
