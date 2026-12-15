// Carril B, 2.ª tarea (spec 02b CA-1 a CA-3; RN-11, RN-18, RN-36, P-32).
// Pestañas Por revisar / Aprobadas / Historial. Aprobar desde la lista solo si NO hay conflicto:
// con conflicto se abre el detalle para ver la advertencia antes [PROVISIONAL P-32].
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Boton } from '../../components/Boton'
import { Cargando, ErrorPantalla, Vacio } from '../../components/EstadosPantalla'
import { Aviso } from './Aviso'
import { PESTANAS, aprobacionVencida, errorDeSolicitud, mensajeDeError, repartirPestanas, type Pestana, type SolicitudAdmin } from './solicitudes'
import { cambiarEstado, listarSolicitudes } from './solicitudesApi'
import { TarjetaSolicitud } from './TarjetaSolicitud'
import { useCarga } from './useCarga'
import estilos from './Solicitudes.module.css'

export function PaginaSolicitudes() {
  const { t } = useTranslation('catalogo')
  const carga = useCarga('solicitudes', listarSolicitudes)
  const [pestana, setPestana] = useState<Pestana>('por_revisar')
  const [aviso, setAviso] = useState<string | null>(null)

  return (
    <div className={estilos.pagina}>
      <h1>{t('marcador.solicitudes')}</h1>
      {aviso && <Aviso mensaje={aviso} onCerrar={() => setAviso(null)} />}
      {carga.estado === 'cargando' && <Cargando tarjetas={3} />}
      {carga.estado === 'error' && <ErrorPantalla mensaje={t('admin.errorCarga')} onReintentar={carga.reintentar} />}
      {carga.estado === 'listo' && (
        <Contenido
          solicitudes={carga.datos}
          pestana={pestana}
          onPestana={setPestana}
          onAprobada={() => {
            setAviso(t('admin.aprobada'))
            carga.reintentar()
          }}
        />
      )}
    </div>
  )
}

interface ContenidoProps {
  solicitudes: SolicitudAdmin[]
  pestana: Pestana
  onPestana: (p: Pestana) => void
  onAprobada: () => void
}

function Contenido({ solicitudes, pestana, onPestana, onAprobada }: ContenidoProps) {
  const { t } = useTranslation('catalogo')
  const grupos = repartirPestanas(solicitudes)
  const visibles = grupos[pestana]
  return (
    <>
      <div className={estilos.pestanas} role="group" aria-label={t('admin.etiquetaPestanas')}>
        {PESTANAS.map((p) => (
          <button key={p} type="button" className={estilos.pestana} aria-pressed={p === pestana} onClick={() => onPestana(p)}>
            {t('admin.pestanaConNumero', { nombre: t(`admin.pestanas.${p}`), count: grupos[p].length })}
          </button>
        ))}
      </div>
      {visibles.length === 0 ? (
        <Vacio mensaje={t(`admin.vacio.${pestana}`)} />
      ) : (
        <ul className={estilos.lista}>
          {visibles.map((s) => (
            <TarjetaSolicitud
              key={s.id}
              solicitud={s}
              accion={s.status === 'pending' && !s.has_conflict && !aprobacionVencida(s, new Date()) ? <AprobarRapido id={s.id} onAprobada={onAprobada} /> : undefined}
            />
          ))}
        </ul>
      )}
    </>
  )
}

function AprobarRapido({ id, onAprobada }: { id: number; onAprobada: () => void }) {
  const { t, i18n } = useTranslation(['catalogo', 'reservas'])
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const enCurso = useRef(false) // sin doble toque (DESIGN.md §7), aun antes de que React pinte "cargando"

  async function aprobar() {
    if (enCurso.current) return
    enCurso.current = true
    setCargando(true)
    setError(null)
    try {
      await cambiarEstado(id, 'approved')
      onAprobada()
    } catch (e) {
      setError(mensajeDeError(errorDeSolicitud(e), t, (c) => i18n.exists(c)))
      enCurso.current = false
      setCargando(false)
    }
  }

  return (
    <>
      <Boton variante="secundario" ancho cargando={cargando} textoCargando={t('catalogo:admin.aprobando')} onClick={() => void aprobar()}>
        {t('catalogo:admin.aprobar')}
      </Boton>
      {error && (
        <p className={estilos.error} role="alert">
          {error}
        </p>
      )}
    </>
  )
}
