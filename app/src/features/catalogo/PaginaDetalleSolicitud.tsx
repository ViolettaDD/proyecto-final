// Carril B, 2.ª tarea (spec 02b CA-5, CA-6; RN-18, RN-22, RN-35, RN-36, P-12, P-32, P-36).
// Detalle de una solicitud para el admin: datos, artículos, conflicto, nota interna y botones según el estado.
// Los cambios los valida change_request_status (C); aquí solo se ofrecen las transiciones posibles.
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Boton } from '../../components/Boton'
import { Cargando, ErrorPantalla, Vacio } from '../../components/EstadosPantalla'
import { EtiquetaEstado } from '../../components/EtiquetaEstado'
import {
  diaRelativo,
  formatearCodigoReserva,
  formatearDuracion,
  formatearFechaCorta,
  formatearHora,
} from '../../lib/fechas'
import { Aviso } from './Aviso'
import { esEditable } from './editarSolicitud'
import { formatearFranja, idiomaDe } from './formato'
import { IconoArticulo, type TipoIcono } from './Iconos'
import {
  ESTADO_DE_ACCION,
  accionesDe,
  aprobacionVencida,
  devolucionBloquea,
  errorDeSolicitud,
  mensajeDeError,
  type AccionAdmin,
  type ArticuloSolicitud,
  type SolicitudAdmin,
} from './solicitudes'
import { cambiarEstado, leerSolicitud } from './solicitudesApi'
import { useCarga } from './useCarga'
import estilos from './Solicitudes.module.css'

const MAX_NOTA = 280 // P-12, igual que la nota del estudiante
/** Códigos tras los que lo que se ve ya no es cierto: se vuelve a cargar. */
const RECARGAR_TRAS = ['invalid_transition', 'not_found', 'expired']

const AVISO_ACTUALIZADO = 'catalogo:admin.editar.actualizado'

export function PaginaDetalleSolicitud() {
  // key: al ir de una solicitud a otra (enlace de Conflicto) no se arrastran el aviso ni el error.
  const id = useParams().id ?? ''
  return <DetallePorId key={id} id={Number(id)} />
}

function DetallePorId({ id }: { id: number }) {
  const { t } = useTranslation('catalogo')
  const carga = useCarga(`solicitud-${id}`, () => leerSolicitud(id))
  // Al volver de Editar artículos (spec 02c) llega el aviso "Artículos actualizados".
  // Viaja la clave de i18n, no el texto: así sigue el idioma (RN-34). Se borra del historial al leerla.
  const ubicacion = useLocation()
  const navegar = useNavigate()
  const claveAlLlegar = (ubicacion.state as { avisoClave?: unknown } | null)?.avisoClave
  // Solo se acepta el aviso conocido: el state del historial no decide qué texto se muestra.
  const [avisoClave, setAvisoClave] = useState<string | null>(claveAlLlegar === AVISO_ACTUALIZADO ? AVISO_ACTUALIZADO : null)
  useEffect(() => {
    if (claveAlLlegar !== undefined) void navegar(ubicacion.pathname, { replace: true, state: null })
  }, [claveAlLlegar, navegar, ubicacion.pathname])
  const [aviso, setAviso] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  return (
    <div className={estilos.pagina}>
      <Link className={estilos.volver} to="/admin/solicitudes">
        <span aria-hidden="true">←</span> {t('admin.detalle.verSolicitudes')}
      </Link>
      {aviso && <Aviso mensaje={aviso} onCerrar={() => setAviso(null)} />}
      {!aviso && avisoClave && <Aviso mensaje={t(avisoClave)} onCerrar={() => setAvisoClave(null)} />}
      {error && (
        <p className={estilos.error} role="alert">
          {error}
        </p>
      )}
      {carga.estado === 'cargando' && <Cargando tarjetas={2} />}
      {carga.estado === 'error' && <ErrorPantalla mensaje={t('admin.errorCarga')} onReintentar={carga.reintentar} />}
      {carga.estado === 'listo' && !carga.datos && <Vacio mensaje={t('admin.detalle.noExiste')} />}
      {carga.estado === 'listo' && carga.datos && (
        <Detalle
          // Al recargar con otro estado se reinicia la nota y la confirmación.
          key={`${carga.datos.id}-${carga.datos.status}`}
          solicitud={carga.datos}
          onHecho={(mensaje) => {
            setError(null)
            setAviso(mensaje)
            carga.reintentar()
          }}
          onError={(mensaje, recargar) => {
            setAviso(null)
            setError(mensaje)
            if (recargar) carga.reintentar()
          }}
        />
      )}
    </div>
  )
}

interface DetalleProps {
  solicitud: SolicitudAdmin
  onHecho: (mensaje: string) => void
  onError: (mensaje: string, recargar: boolean) => void
}

function Detalle({ solicitud: s, onHecho, onError }: DetalleProps) {
  const { t, i18n } = useTranslation(['catalogo', 'common', 'reservas'])
  const idioma = idiomaDe(i18n.language)
  const codigo = formatearCodigoReserva(s.code)
  // Vencida: C respondería 'expired' al aprobar; solo queda Rechazar.
  const acciones = accionesDe(s.status).filter((a) => a !== 'aprobar' || !aprobacionVencida(s, new Date()))
  const [nota, setNota] = useState(s.admin_note ?? '')
  const [confirmando, setConfirmando] = useState<AccionAdmin | null>(null)
  const [guardando, setGuardando] = useState<AccionAdmin | null>(null)
  const enCurso = useRef(false) // sin doble toque (DESIGN.md §7)

  const necesitaConfirmar = (a: AccionAdmin) =>
    a === 'rechazar' || a === 'cancelar' || (a === 'devolucion' && devolucionBloquea(s, new Date()))

  async function ejecutar(a: AccionAdmin) {
    if (enCurso.current) return
    enCurso.current = true
    setGuardando(a)
    try {
      await cambiarEstado(s.id, ESTADO_DE_ACCION[a], nota)
      onHecho(t('catalogo:admin.detalle.hecho', { estado: t(`common:estados.reserva.${ESTADO_DE_ACCION[a]}`) }))
    } catch (e) {
      const err = errorDeSolicitud(e)
      onError(mensajeDeError(err, t, (c) => i18n.exists(c)), RECARGAR_TRAS.includes(err.codigo))
    } finally {
      enCurso.current = false
      setGuardando(null)
      setConfirmando(null)
    }
  }

  const tocar = (a: AccionAdmin) => (necesitaConfirmar(a) ? setConfirmando(a) : void ejecutar(a))

  return (
    <>
      <h1 className="numeros">{t('catalogo:admin.detalle.titulo', { codigo })}</h1>
      <div className={estilos.etiquetas}>
        <EtiquetaEstado estado={s.status} />
        {s.has_conflict && <EtiquetaEstado estado="conflict" />}
      </div>

      <div className={estilos.caja}>
        <p>{fraseAdmin(s, t, idioma)}</p>
      </div>

      {s.has_conflict && s.conflicts_with_code !== null && (
        <div className={`${estilos.caja} ${estilos.cajaConflicto}`}>
          <p>{t('catalogo:admin.detalle.conflicto', { codigo: formatearCodigoReserva(s.conflicts_with_code) })}</p>
          {s.conflicts_with !== null && (
            <Link to={`/admin/solicitudes/${s.conflicts_with}`}>
              {t('catalogo:admin.detalle.verConflicto', { codigo: formatearCodigoReserva(s.conflicts_with_code) })}
            </Link>
          )}
        </div>
      )}

      <section className={estilos.seccion}>
        <h2 className={estilos.rotulo}>{t('catalogo:admin.detalle.estudiante')}</h2>
        {s.full_name && <p>{s.full_name}</p>}
        <p>{s.email}</p>
      </section>

      <section className={estilos.seccion}>
        <h2 className={estilos.rotulo}>{t('catalogo:admin.detalle.fechaUso')}</h2>
        <p className="numeros">{formatearFranja({ inicio: new Date(s.starts_at), fin: new Date(s.ends_at) }, idioma, t)}</p>
      </section>

      <section className={estilos.seccion}>
        <h2 className={estilos.rotulo}>{t('catalogo:admin.detalle.articulos', { count: s.items_count })}</h2>
        <ul className={estilos.articulos}>
          {s.items.map((a) => (
            <FilaArticulo key={a.id} articulo={a} />
          ))}
        </ul>
        {/* Spec 02c (RN-21, DE-24): solo En espera o Aprobada. */}
        {esEditable(s.status) && (
          <Link className={estilos.enlaceEditar} to={`/admin/solicitudes/${s.id}/editar`}>
            {t('catalogo:admin.editar.boton')}
          </Link>
        )}
      </section>

      {s.student_note && (
        <section className={estilos.seccion}>
          <h2 className={estilos.rotulo}>{t('catalogo:admin.detalle.notaEstudiante')}</h2>
          <p>{s.student_note}</p>
        </section>
      )}

      {acciones.length > 0 ? (
        <div className={estilos.notaInterna}>
          <span className={estilos.rotulo}>{t('catalogo:admin.detalle.soloAdmins')}</span>
          <label htmlFor="nota-interna">{t('catalogo:admin.detalle.notaInterna')}</label>
          <textarea
            id="nota-interna"
            aria-describedby="nota-ayuda"
            maxLength={MAX_NOTA}
            rows={3}
            value={nota}
            onChange={(e) => setNota(e.target.value)}
          />
          <p id="nota-ayuda" className={`numeros ${estilos.secundario}`}>
            {t('catalogo:admin.detalle.ayudaNota')} <span>{t('catalogo:admin.detalle.contador', { n: nota.length })}</span>
          </p>
        </div>
      ) : (
        s.admin_note && (
          <div className={estilos.notaInterna}>
            <span className={estilos.rotulo}>{t('catalogo:admin.detalle.soloAdmins')}</span>
            <h2 className={estilos.rotulo}>{t('catalogo:admin.detalle.notaInterna')}</h2>
            <p>{s.admin_note}</p>
          </div>
        )
      )}

      {confirmando ? (
        <div className={estilos.confirmar} role="alertdialog" aria-labelledby="confirmar-texto">
          <p id="confirmar-texto">
            {confirmando === 'devolucion'
              ? t('catalogo:admin.confirmar.devolucion')
              : t(`catalogo:admin.confirmar.${confirmando}`, { codigo })}
          </p>
          <div className={estilos.acciones}>
            <Boton
              variante={confirmando === 'devolucion' ? 'principal' : 'peligro'}
              ancho
              cargando={guardando !== null}
              textoCargando={t('catalogo:admin.acciones.guardando')}
              onClick={() => void ejecutar(confirmando)}
            >
              {t(`catalogo:admin.confirmar.${confirmando === 'rechazar' ? 'siRechazar' : confirmando === 'cancelar' ? 'siCancelar' : 'siDevolucion'}`)}
            </Boton>
            <Boton variante="secundario" ancho autoFocus disabled={guardando !== null} onClick={() => setConfirmando(null)}>
              {t('catalogo:admin.confirmar.volver')}
            </Boton>
          </div>
        </div>
      ) : (
        acciones.length > 0 && (
          <div className={estilos.acciones}>
            {acciones.map((a, i) => (
              <Boton
                key={a}
                variante={i === 0 ? 'principal' : 'peligro'}
                ancho
                cargando={guardando === a}
                disabled={guardando !== null && guardando !== a}
                textoCargando={t('catalogo:admin.acciones.guardando')}
                onClick={() => tocar(a)}
              >
                {t(`catalogo:admin.acciones.${a}`)}
              </Boton>
            ))}
          </div>
        )
      )}
    </>
  )
}

function FilaArticulo({ articulo: a }: { articulo: ArticuloSolicitud }) {
  const { t } = useTranslation('catalogo')
  const icono: TipoIcono = a.kind === 'space' ? 'espacio' : a.kind === 'kit' ? 'kit' : 'caja'
  return (
    <li className={estilos.articulo}>
      {a.image_url ? (
        <img className={estilos.miniatura} src={a.image_url} alt="" loading="lazy" />
      ) : (
        <IconoArticulo tipo={icono} tamano={48} />
      )}
      <span className={estilos.seccion}>
        <span>{a.name}</span>
        <span className={`numeros ${estilos.secundario}`}>
          {a.unit_label
            ? t('admin.detalle.unidad', { unidad: a.unit_label })
            : a.quantity > 1
              ? t('admin.detalle.cantidad', { count: a.quantity })
              : null}
        </span>
      </span>
    </li>
  )
}

/** Frase de ayuda del admin para cada estado (DESIGN.md §8). */
function fraseAdmin(
  s: SolicitudAdmin,
  t: ReturnType<typeof useTranslation>['t'],
  idioma: ReturnType<typeof idiomaDe>,
  ahora: Date = new Date(),
): string {
  const fin = new Date(s.ends_at)
  switch (s.status) {
    case 'cancelled':
      return t(`catalogo:admin.frases.${s.cancelled_by === 'admin' ? 'cancelled_admin' : 'cancelled_student'}`)
    case 'in_progress':
      return diaRelativo(fin, ahora) === 'hoy'
        ? t('catalogo:admin.frases.in_progress_hoy', { hora: formatearHora(fin) })
        : t('catalogo:admin.frases.in_progress', { dia: formatearFechaCorta(fin, idioma), hora: formatearHora(fin) })
    case 'overdue':
      return t('catalogo:admin.frases.overdue', { duracion: formatearDuracion((ahora.getTime() - fin.getTime()) / 60000) })
    case 'completed':
      return s.returned_at
        ? t('catalogo:admin.frases.completed', { hora: formatearHora(new Date(s.returned_at)) })
        : t('catalogo:admin.frases.completed_sinHora')
    default:
      return t(`catalogo:admin.frases.${s.status}`)
  }
}
