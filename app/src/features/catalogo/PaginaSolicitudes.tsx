// Carril B, 2.ª tarea (spec 02b CA-1 a CA-3; RN-11, RN-18, RN-36, P-32).
// Pestañas Por revisar / Aprobadas / Historial. Aprobar desde la lista solo si NO hay conflicto:
// con conflicto se abre el detalle para ver la advertencia antes [PROVISIONAL P-32].
// CA-9: en la compu, lista a la izquierda y detalle a la derecha con la misma dirección
// (/admin/solicitudes/:id); en el celular, /admin/solicitudes/:id es el detalle a pantalla completa.
import { useRef, useState } from 'react'
import { useParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Boton } from '../../components/Boton'
import { Cargando, ErrorPantalla, Vacio } from '../../components/EstadosPantalla'
import { Aviso } from './Aviso'
import { PESTANAS, aprobacionVencida, errorDeSolicitud, mensajeDeError, repartirPestanas, type Pestana, type SolicitudAdmin } from './solicitudes'
import { cambiarEstado, listarSolicitudes } from './solicitudesApi'
import { DetalleSolicitud, PaginaDetalleSolicitud } from './PaginaDetalleSolicitud'
import { TarjetaSolicitud } from './TarjetaSolicitud'
import { useEsCompu } from './useEsCompu'
import { useCarga } from './useCarga'
import estilos from './Solicitudes.module.css'

export function PaginaSolicitudes() {
  const textoId = useParams().id
  const esCompu = useEsCompu()
  if (textoId !== undefined && !esCompu) return <PaginaDetalleSolicitud />
  return <ListaSolicitudes idEnRuta={textoId === undefined ? null : Number(textoId)} esCompu={esCompu} />
}

function ListaSolicitudes({ idEnRuta, esCompu }: { idEnRuta: number | null; esCompu: boolean }) {
  const { t } = useTranslation('catalogo')
  const carga = useCarga('solicitudes', listarSolicitudes)
  // null: el admin no eligió pestaña; se usa la de la solicitud de la ruta o Por revisar.
  const [pestanaElegida, setPestana] = useState<Pestana | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const grupos = carga.estado === 'listo' ? repartirPestanas(carga.datos) : null
  const pestanaDeRuta = grupos && idEnRuta !== null ? PESTANAS.find((p) => grupos[p].some((s) => s.id === idEnRuta)) : undefined
  const pestana = pestanaElegida ?? pestanaDeRuta ?? 'por_revisar'
  // En la compu, sin una elegida se abre la primera de la pestaña.
  const idElegido = esCompu ? (idEnRuta ?? grupos?.[pestana][0]?.id ?? null) : null

  return (
    <div className={estilos.pagina}>
      <h1>{t('marcador.solicitudes')}</h1>
      {aviso && <Aviso mensaje={aviso} onCerrar={() => setAviso(null)} />}
      {carga.estado === 'cargando' && <Cargando tarjetas={3} />}
      {carga.estado === 'error' && <ErrorPantalla mensaje={t('admin.errorCarga')} onReintentar={carga.reintentar} />}
      {grupos && (
        <div className={esCompu ? estilos.dosColumnas : undefined}>
          <div className={estilos.pagina}>
            <Contenido
              grupos={grupos}
              pestana={pestana}
              onPestana={setPestana}
              esCompu={esCompu}
              idElegido={idElegido}
              onAprobada={() => {
                setAviso(t('admin.aprobada'))
                carga.reintentar()
              }}
            />
          </div>
          {idElegido !== null && <DetalleSolicitud key={idElegido} id={idElegido} enPanel onCambio={carga.reintentar} />}
        </div>
      )}
    </div>
  )
}

interface ContenidoProps {
  grupos: Record<Pestana, SolicitudAdmin[]>
  pestana: Pestana
  onPestana: (p: Pestana) => void
  esCompu: boolean
  idElegido: number | null
  onAprobada: () => void
}

function Contenido({ grupos, pestana, onPestana, esCompu, idElegido, onAprobada }: ContenidoProps) {
  const { t } = useTranslation('catalogo')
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
              elegida={s.id === idElegido}
              conFlecha={esCompu}
              // En la compu, Aprobar está en el detalle de al lado (CA-9).
              accion={!esCompu && s.status === 'pending' && !s.has_conflict && !aprobacionVencida(s, new Date()) ? <AprobarRapido id={s.id} onAprobada={onAprobada} /> : undefined}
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
