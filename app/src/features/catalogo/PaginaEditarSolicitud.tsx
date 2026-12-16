// Carril B (spec 02c; RN-21, D-45, DE-24). El administrador agrega, quita y cambia artículos de una reserva
// En espera o Aprobada. Los cambios se acumulan aquí y se guardan con UNA llamada a admin_update_reservation_items,
// que valida todo en la base. Las fechas no cambian.
import { useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Boton } from '../../components/Boton'
import { Cargando, ErrorPantalla, Vacio } from '../../components/EstadosPantalla'
import { EtiquetaEstado } from '../../components/EtiquetaEstado'
import { formatearCodigoReserva } from '../../lib/fechas'
import { AgregarArticulo } from './AgregarArticulo'
import { Contador } from './Contador'
import {
  aPayload,
  claveDe,
  desdeSolicitud,
  errorDeEdicion,
  esEditable,
  hayCambios,
  type ArticuloConIds,
  type CodigoEdicion,
  type ArticuloEditable,
  type ProblemaArticulo,
} from './editarSolicitud'
import { formatearFranja, idiomaDe } from './formato'
import { IconoArticulo, IconoEquis } from './Iconos'
import type { SolicitudAdmin } from './solicitudes'
import { buscarParaAgregar, cambiarArticulos, leerLotes, leerSolicitud } from './solicitudesApi'
import { useCarga } from './useCarga'
import estilos from './Solicitudes.module.css'

interface Datos {
  solicitud: SolicitudAdmin
  /** Tope del contador de cada lote sin número (stock_items.id → máximo). */
  topes: Map<number, number>
}

async function cargar(id: number): Promise<Datos | null> {
  const solicitud = await leerSolicitud(id)
  if (!solicitud) return null
  const topes = new Map<number, number>()
  if (!esEditable(solicitud.status)) return { solicitud, topes }
  const lista = desdeSolicitud(solicitud.items as ArticuloConIds[])
  const lotes = await leerLotes(lista.filter((a) => a.kind === 'stock_item').map((a) => a.id))
  if (lotes.length > 0) {
    // Lo libre en la franja por equipo. Una Aprobada ya ocupa su propia cantidad: se le suma de vuelta.
    const filas = await buscarParaAgregar({ inicio: solicitud.starts_at, fin: solicitud.ends_at }, null)
    const libres = new Map(filas.filter((f) => f.kind === 'product').map((f) => [f.item_id, f.free_units]))
    for (const l of lotes) {
      const propia = solicitud.status === 'approved' ? (lista.find((a) => a.kind === 'stock_item' && a.id === l.id)?.quantity ?? 0) : 0
      topes.set(l.id, Math.max(1, Math.min(l.quantity, (libres.get(l.product_id) ?? 0) + propia)))
    }
  }
  return { solicitud, topes }
}

export function PaginaEditarSolicitud() {
  const { t } = useTranslation('catalogo')
  const id = Number(useParams().id ?? '')
  const carga = useCarga(`editar-solicitud-${id}`, () => cargar(id))
  return (
    <div className={estilos.pagina}>
      <Link className={estilos.volver} to={`/admin/solicitudes/${id}`}>
        <span aria-hidden="true">←</span> {t('admin.editar.volver')}
      </Link>
      {carga.estado === 'cargando' && <Cargando tarjetas={2} />}
      {carga.estado === 'error' && <ErrorPantalla mensaje={t('admin.errorCarga')} onReintentar={carga.reintentar} />}
      {carga.estado === 'listo' && !carga.datos && <Vacio mensaje={t('admin.detalle.noExiste')} />}
      {carga.estado === 'listo' && carga.datos && <Editor key={carga.datos.solicitud.id} {...carga.datos} />}
    </div>
  )
}

function Editor({ solicitud: s, topes }: Datos) {
  const { t, i18n } = useTranslation(['catalogo', 'common'])
  const navegar = useNavigate()
  const codigo = formatearCodigoReserva(s.code)
  const [original] = useState(() => desdeSolicitud(s.items as ArticuloConIds[]))
  const [lista, setLista] = useState<ArticuloEditable[]>(original)
  const [guardando, setGuardando] = useState(false)
  // Se guarda el código, no el texto: así el mensaje cambia de idioma con el botón ES / EN (RN-34).
  const [error, setError] = useState<CodigoEdicion | null>(null)
  const [problemas, setProblemas] = useState<ProblemaArticulo[]>([])
  const [topesNuevos, setTopesNuevos] = useState<Map<number, number>>(new Map())
  const enCurso = useRef(false) // sin doble toque (DESIGN.md §7)
  const volver = `/admin/solicitudes/${s.id}`

  const encabezado = (
    <>
      <h1 className="numeros">{t('catalogo:admin.editar.titulo', { codigo })}</h1>
      <div className={estilos.etiquetas}>
        <EtiquetaEstado estado={s.status} />
      </div>
      <section className={estilos.seccion}>
        <h2 className={estilos.rotulo}>{t('catalogo:admin.detalle.estudiante')}</h2>
        {s.full_name && <p>{s.full_name}</p>}
        <p>{s.email}</p>
      </section>
      <section className={estilos.seccion}>
        <h2 className={estilos.rotulo}>{t('catalogo:admin.detalle.fechaUso')}</h2>
        <p className="numeros">
          {formatearFranja({ inicio: new Date(s.starts_at), fin: new Date(s.ends_at) }, idiomaDe(i18n.language), t)}
        </p>
      </section>
    </>
  )

  if (!esEditable(s.status)) {
    return (
      <>
        {encabezado}
        <div className={estilos.caja}>
          <p>{t('catalogo:admin.editar.noEditable')}</p>
        </div>
      </>
    )
  }

  const enLista = new Set(lista.map(claveDe))
  const cambio = hayCambios(original, lista)
  const motivo = lista.length === 0 ? t('catalogo:admin.editar.minimoUno') : !cambio ? t('catalogo:admin.editar.sinCambios') : undefined

  const actualizar = (nueva: ArticuloEditable[]) => {
    setLista(nueva)
    setProblemas([])
    setError(null)
  }

  async function guardar() {
    if (enCurso.current || motivo) return
    enCurso.current = true
    setGuardando(true)
    setError(null)
    try {
      await cambiarArticulos(s.id, aPayload(lista))
      void navegar(volver, { state: { avisoClave: 'catalogo:admin.editar.actualizado' } })
    } catch (e) {
      const err = errorDeEdicion(e)
      setProblemas(err.detalle)
      setError(err.codigo)
    } finally {
      enCurso.current = false
      setGuardando(false)
    }
  }

  return (
    <>
      {encabezado}

      {/* Mientras guarda, nada de la lista ni de "Agregar artículo" se puede tocar (lo que salió ya no cambia). */}
      <fieldset className={estilos.bloqueo} disabled={guardando} aria-labelledby="titulo-articulos">
      <section className={estilos.seccion} aria-labelledby="titulo-articulos">
        <h2 id="titulo-articulos" className={estilos.rotulo}>
          {t('catalogo:admin.editar.articulos', { count: lista.length })}
        </h2>
        <ul className={estilos.articulos}>
          {lista.map((a) => {
            const problema = problemas.find((p) => p.kind === a.kind && p.id === a.id)
            const tope = topes.get(a.id) ?? topesNuevos.get(a.id) ?? a.quantity
            return (
              <li key={claveDe(a)} className={estilos.articuloEditable} aria-label={a.nombre}>
                <div className={estilos.articulo}>
                  {a.imagen ? (
                    <img className={estilos.miniatura} src={a.imagen} alt="" loading="lazy" />
                  ) : (
                    <IconoArticulo tipo={a.esEspacio ? 'espacio' : a.kind === 'kit' ? 'kit' : 'caja'} tamano={48} />
                  )}
                  <span className={estilos.seccion}>
                    <span>{a.nombre}</span>
                    {a.unidad && (
                      <span className={`numeros ${estilos.secundario}`}>
                        {t('catalogo:admin.detalle.unidad', { unidad: a.unidad })}
                      </span>
                    )}
                  </span>
                  <Boton
                    variante="peligro"
                    aria-label={t('catalogo:admin.editar.quitarNombre', { nombre: a.nombre })}
                    disabled={guardando}
                    onClick={() => actualizar(lista.filter((x) => claveDe(x) !== claveDe(a)))}
                  >
                    <span className={estilos.conIcono}>
                      <IconoEquis />
                      {t('catalogo:admin.editar.quitar')}
                    </span>
                  </Boton>
                </div>
                {a.kind === 'stock_item' && (
                  <Contador
                    valor={a.quantity}
                    max={Math.max(tope, 1)}
                    onCambio={(n) => actualizar(lista.map((x) => (claveDe(x) === claveDe(a) ? { ...x, quantity: n } : x)))}
                  />
                )}
                {problema && (
                  <p className={estilos.problema}>
                    <span aria-hidden="true">⚠ </span>
                    {t(`catalogo:admin.editar.motivos.${problema.reason}`)}
                  </p>
                )}
              </li>
            )
          })}
        </ul>
      </section>

      <AgregarArticulo
        franja={{ inicio: s.starts_at, fin: s.ends_at }}
        enLista={enLista}
        onAgregar={(a, tope) => {
          if (a.kind === 'stock_item' && tope !== undefined) setTopesNuevos((m) => new Map(m).set(a.id, tope))
          actualizar([...lista, a])
        }}
      />
      </fieldset>

      {/* Junto a los botones: en el celular, "Guardar cambios" queda al fondo de la página. */}
      {error && (
        <p className={estilos.error} role="alert">
          {t(`catalogo:admin.editar.errores.${error}`)}
        </p>
      )}
      <div className={estilos.acciones}>
        <Boton
          ancho
          cargando={guardando}
          textoCargando={t('catalogo:admin.editar.guardando')}
          disabled={motivo !== undefined}
          motivoDesactivado={motivo}
          onClick={() => void guardar()}
        >
          {t('catalogo:admin.editar.guardar')}
        </Boton>
        <Boton variante="texto" ancho disabled={guardando} onClick={() => void navegar(volver)}>
          {t('catalogo:admin.editar.descartar')}
        </Boton>
      </div>
    </>
  )
}
