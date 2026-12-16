// Carril B, 2.ª tarea (spec 02b CA-5, CA-6; RN-18, RN-22, RN-35, RN-36, P-12, P-32, P-36).
// Detalle de una solicitud para el admin: datos, artículos, conflicto, nota interna y botones según el estado.
// Los cambios los valida change_request_status (C); aquí solo se ofrecen las transiciones posibles.
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Boton } from '../../components/Boton'
import { Cargando, ErrorPantalla, Vacio } from '../../components/EstadosPantalla'
import { EtiquetaEstado } from '../../components/EtiquetaEstado'
import { Icono, type NombreIcono } from '../../components/Icono'
import {
  diaRelativo,
  formatearCodigoReserva,
  formatearDuracion,
  formatearFechaCorta,
  formatearHora,
  formatearRangoFechas,
  formatearRangoHoras,
} from '../../lib/fechas'
import { tieneComprobante } from '../reservas/reglas'
import { Aviso } from './Aviso'
import { BotonComprobante } from './BotonComprobante'
import { esEditable } from './editarSolicitud'
import { idiomaDe } from './formato'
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

const ICONO_ACCION: Record<AccionAdmin, NombreIcono> = {
  aprobar: 'check',
  rechazar: 'close',
  retiro: 'output',
  cancelar: 'close',
  devolucion: 'input',
}

const AVISO_ACTUALIZADO = 'catalogo:admin.editar.actualizado'

export function PaginaDetalleSolicitud() {
  // key: al ir de una solicitud a otra (enlace de Conflicto) no se arrastran el aviso ni el error.
  const id = useParams().id ?? ''
  return <DetalleSolicitud key={id} id={Number(id)} />
}

interface DetalleSolicitudProps {
  id: number
  /** Spec 02b CA-9: en la compu va a la derecha de la lista (sin "volver" y con h2). */
  enPanel?: boolean
  /** Tras una acción, para que la lista también se recargue. */
  onCambio?: () => void
}

export function DetalleSolicitud({ id, enPanel = false, onCambio }: DetalleSolicitudProps) {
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
    <div className={enPanel ? estilos.panelDetalle : estilos.pagina}>
      {!enPanel && (
        <Link className={estilos.volver} to="/admin/solicitudes">
          <span aria-hidden="true">←</span> {t('admin.detalle.verSolicitudes')}
        </Link>
      )}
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
          enPanel={enPanel}
          onHecho={(mensaje) => {
            setError(null)
            setAviso(mensaje)
            carga.reintentar()
            onCambio?.()
          }}
          onError={(mensaje, recargar) => {
            setAviso(null)
            setError(mensaje)
            if (recargar) {
              carga.reintentar()
              onCambio?.()
            }
          }}
        />
      )}
    </div>
  )
}

interface DetalleProps {
  solicitud: SolicitudAdmin
  enPanel: boolean
  onHecho: (mensaje: string) => void
  onError: (mensaje: string, recargar: boolean) => void
}

function Detalle({ solicitud: s, enPanel, onHecho, onError }: DetalleProps) {
  const { t, i18n } = useTranslation(['catalogo', 'common', 'reservas'])
  const idioma = idiomaDe(i18n.language)
  const codigo = formatearCodigoReserva(s.code)
  const Titulo = enPanel ? 'h2' : 'h1'
  const Sub = enPanel ? 'h3' : 'h2'
  const inicio = new Date(s.starts_at)
  const fin = new Date(s.ends_at)
  const mismoDia = formatearFechaCorta(inicio, idioma) === formatearFechaCorta(fin, idioma)
  /** Solo la hora si es un día; con la fecha si son días distintos. */
  const momento = (d: Date) => (mismoDia ? formatearHora(d) : `${formatearFechaCorta(d, idioma)}, ${formatearHora(d)}`)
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
      <div className={estilos.cabeceraDetalle}>
        <Titulo className={`numeros ${estilos.codigo}`} aria-label={t('catalogo:admin.detalle.titulo', { codigo })}>
          {codigo}
        </Titulo>
        <span className={estilos.etiquetas}>
          <EtiquetaEstado estado={s.status} />
          {s.has_conflict && <EtiquetaEstado estado="conflict" />}
        </span>
      </div>
      <p className={estilos.frase}>{fraseAdmin(s, t, idioma)}</p>

      {s.has_conflict && s.conflicts_with_code !== null && (
        <div className={estilos.cajaConflicto}>
          <Icono nombre="stacks" className={estilos.iconoCaja} />
          <p>{t('catalogo:admin.detalle.conflicto', { codigo: formatearCodigoReserva(s.conflicts_with_code) })}</p>
          {s.conflicts_with !== null && (
            <Link to={`/admin/solicitudes/${s.conflicts_with}`}>
              {t('catalogo:admin.detalle.verConflicto', { codigo: formatearCodigoReserva(s.conflicts_with_code) })}
            </Link>
          )}
        </div>
      )}

      <div className={estilos.columnas}>
        <section className={estilos.seccion}>
          <Sub className={estilos.rotulo}>{t('catalogo:admin.detalle.estudiante')}</Sub>
          {s.full_name && <p className={estilos.dato}>{s.full_name}</p>}
          <p className={estilos.secundario}>{s.email}</p>
        </section>
        <section className={estilos.seccion}>
          <Sub className={estilos.rotulo}>{t('catalogo:admin.detalle.fechaUso')}</Sub>
          <p className={`numeros ${estilos.dato}`}>
            {mismoDia ? formatearFechaCorta(inicio, idioma) : formatearRangoFechas(inicio, fin, idioma)}
          </p>
          <p className={`numeros ${estilos.secundario}`}>{formatearRangoHoras(inicio, fin)}</p>
        </section>
        <section className={estilos.seccion}>
          <Sub className={estilos.rotulo}>{t('catalogo:admin.detalle.retiroDevolucion')}</Sub>
          <p className={`numeros ${estilos.dato}`}>{t('catalogo:admin.detalle.retira', { momento: momento(inicio) })}</p>
          <p className={`numeros ${estilos.secundario}`}>{t('catalogo:admin.detalle.devuelve', { momento: momento(fin) })}</p>
        </section>
      </div>

      {tieneComprobante(s) && <BotonComprobante solicitud={s} />}

      <section className={estilos.seccion}>
        <Sub className={estilos.rotulo}>{t('catalogo:admin.detalle.articulos', { count: s.items_count })}</Sub>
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
        <section className={estilos.cajaNota}>
          <Icono nombre="info" className={estilos.iconoCaja} />
          <div>
            <Sub className={estilos.rotulo}>{t('catalogo:admin.detalle.notaEstudiante')}</Sub>
            <p>{s.student_note}</p>
          </div>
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
            <Sub className={estilos.rotulo}>{t('catalogo:admin.detalle.notaInterna')}</Sub>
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
                <span className={estilos.conIcono}>
                  <Icono nombre={ICONO_ACCION[a]} tamano={20} />
                  {t(`catalogo:admin.acciones.${a}`)}
                </span>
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
        <span className={estilos.cuadroIcono}>
          <IconoArticulo tipo={icono} tamano={28} />
        </span>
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
