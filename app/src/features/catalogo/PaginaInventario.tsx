// Carril B. Inventario del administrador (spec 02, CA-16 a CA-19; D-31, RN-24, RN-25, RN-38).
// Lista de equipos con contador (total / disponibles / en mantenimiento), buscador, filtro por categoría,
// detalle con sus unidades y cambio de estado. Dañado y Extraviado piden confirmar y sacan la unidad del catálogo.
// Si la base no deja guardar (sesión simulada o sin rol admin), avisa y la pantalla sigue (DESIGN.md §9).
// Spec 02d: agregar equipo, agregar unidades, cambiar cantidad, quitar una unidad y quitar del catálogo.
// Rediseño: en la compu, lista y detalle lado a lado; en el celular, el detalle ocupa la pantalla.
// El equipo elegido va en ?equipo=<id> (el "atrás" del celular vuelve a la lista).
// Después de cada cambio se vuelve a cargar todo y el aviso queda arriba (role="status").
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Boton } from '../../components/Boton'
import { Dialogo } from '../../components/Dialogo'
import { Cargando, ErrorPantalla, Vacio } from '../../components/EstadosPantalla'
import { Icono } from '../../components/Icono'
import type { EstadoUnidad } from '../../lib/estados'
import { AgregarUnidades, CantidadLote, Publicar } from './AccionesEquipo'
import { normalizar, numeroDeUnidad } from './estadoArticulo'
import { SeccionKits } from './SeccionKits'
import { FormularioEquipo } from './FormularioEquipo'
import { EtiquetaUnidad } from './EtiquetaUnidad'
import { IconoBuscar, IconoEquis } from './Iconos'
import {
  ESTADOS_EDITABLES,
  ESTADOS_QUE_SACAN,
  ErrorInventario,
  SinPermisoError,
  cambiarEstadoUnidad,
  quitarUnidad,
  cargarInventario,
  contarEquipo,
  type EquipoInventario,
  type UnidadInventario,
} from './inventarioApi'
import { useCarga } from './useCarga'
import { useEsCompu } from './useEsCompu'
import estilos from './PaginaInventario.module.css'

/** Sin lotes de cantidad: cada unidad va por separado (con número). */
const conNumero = (e: EquipoInventario) => (e.lotes ?? []).length === 0
/** null = "Sin categoría" en el filtro. */
type FiltroCategoria = 'todo' | string | null

export function PaginaInventario() {
  const { t } = useTranslation('catalogo')
  const carga = useCarga('inventario', cargarInventario)
  const esCompu = useEsCompu()
  const [params, setParams] = useSearchParams()
  const [consulta, setConsulta] = useState('')
  const [categoria, setCategoria] = useState<FiltroCategoria>('todo')
  // Cambios guardados en esta sesión: unidad → estado nuevo (sin volver a cargar todo).
  const [cambios, setCambios] = useState<Record<number, EstadoUnidad>>({})
  const aplicarCambio = useCallback((id: number, estado: EstadoUnidad) => setCambios((c) => ({ ...c, [id]: estado })), [])
  const [agregando, setAgregando] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)
  const { reintentar } = carga
  const guardado = useCallback(
    (texto: string) => {
      setAviso(texto)
      setAgregando(false)
      reintentar()
    },
    [reintentar],
  )

  // Spec 02e: la misma página alterna entre equipos y kits/espacios (aria-pressed).
  const [vista, setVista] = useState<'equipos' | 'kits'>('equipos')
  const [totalKits, setTotalKits] = useState<number | null>(null)
  const cerrarAgregar = useCallback(() => setAgregando(false), [])

  const todos = carga.estado === 'listo' ? carga.datos.map((e) => conCambios(e, cambios)) : []
  const categorias = [...new Set(todos.map((e) => e.category))].sort((a, b) =>
    a === null ? 1 : b === null ? -1 : a.localeCompare(b, 'es'),
  )
  const visibles = todos.filter(
    (e) => (categoria === 'todo' || e.category === categoria) && normalizar(e.name).includes(normalizar(consulta)),
  )
  const idEnDireccion = Number(params.get('equipo'))
  const enDireccion = todos.find((e) => e.id === idEnDireccion)
  // En la compu, sin uno elegido se abre el primero de la lista.
  const elegido = esCompu ? (enDireccion ?? visibles[0]) : enDireccion
  const soloDetalle = !esCompu && (vista === 'kits' ? params.has('kit') : enDireccion !== undefined)

  return (
    <div className={estilos.pagina}>
      {!soloDetalle && (
        <div className={estilos.cabecera}>
          <div>
            <h1>{t('inventario.titulo')}</h1>
            {vista === 'equipos' && carga.estado === 'listo' && (
              <p className={estilos.ayuda}>{t('inventario.equipos', { count: todos.length })}</p>
            )}
            {vista === 'kits' && totalKits !== null && <p className={estilos.ayuda}>{t('kits.total', { count: totalKits })}</p>}
          </div>
          <Boton
            onClick={() => {
              setAviso(null)
              setAgregando(true)
            }}
          >
            <span className={estilos.conIcono}>
              <Icono nombre="add" tamano={20} />
              {t(vista === 'kits' ? 'kits.agregar' : 'inventario.agregar')}
            </span>
          </Boton>
        </div>
      )}
      {!soloDetalle && (
        <div className={estilos.alternar} role="group" aria-label={t('kits.vista.etiqueta')}>
          {(['equipos', 'kits'] as const).map((v) => (
            <button
              key={v}
              type="button"
              className={estilos.pastilla}
              aria-pressed={vista === v}
              onClick={() => {
                if (vista === v) return
                setAviso(null)
                setVista(v)
                if (params.has('equipo') || params.has('kit')) setParams({}, { replace: true })
              }}
            >
              {t(`kits.vista.${v}`)}
            </button>
          ))}
        </div>
      )}
      <p className={estilos.aviso} role="status">
        {aviso}
      </p>
      {vista === 'kits' && (
        <SeccionKits
          equipos={carga.estado === 'listo' ? carga.datos : []}
          errorEquipos={carga.estado === 'error'}
          onAviso={setAviso}
          agregando={agregando}
          onCerrarAgregar={cerrarAgregar}
          onTotal={setTotalKits}
        />
      )}
      {vista === 'equipos' && carga.estado === 'cargando' && <Cargando tarjetas={4} />}
      {vista === 'equipos' && carga.estado === 'error' && (
        <ErrorPantalla mensaje={t('inventario.error')} onReintentar={carga.reintentar} />
      )}
      {vista === 'equipos' && carga.estado === 'listo' && soloDetalle && elegido && (
        <>
          <Link className={estilos.volver} to={{ search: '' }}>
            <span aria-hidden="true">←</span> {t('inventario.volver')}
          </Link>
          <DetalleEquipo key={elegido.id} equipo={elegido} onCambio={aplicarCambio} onGuardado={guardado} />
        </>
      )}
      {vista === 'equipos' && carga.estado === 'listo' && !soloDetalle && (
        <>
          <div className={estilos.herramientas}>
            <label className={estilos.buscador}>
              <span className="solo-lector">{t('inventario.etiquetaBuscar')}</span>
              <IconoBuscar />
              <input
                type="search"
                className={estilos.entradaBuscar}
                placeholder={t('inventario.buscar')}
                value={consulta}
                onChange={(e) => setConsulta(e.target.value)}
              />
            </label>
            <div className={estilos.categorias} role="group" aria-label={t('inventario.filtroCategoria')}>
              {(['todo', ...categorias] as FiltroCategoria[]).map((c) => (
                <button
                  key={c ?? '__sin'}
                  type="button"
                  className={estilos.pastilla}
                  aria-pressed={categoria === c}
                  onClick={() => setCategoria(c)}
                >
                  {c === 'todo' ? t('inventario.todo') : (c ?? t('inventario.sinCategoria'))}
                </button>
              ))}
            </div>
          </div>
          <div className={esCompu ? estilos.dosColumnas : undefined}>
            {visibles.length === 0 ? (
              <Vacio
                mensaje={t('inventario.vacio')}
                textoAccion={t('inventario.verTodo')}
                onAccion={() => {
                  setConsulta('')
                  setCategoria('todo')
                }}
              />
            ) : (
              <Lista equipos={visibles} idElegido={esCompu ? (elegido?.id ?? null) : null} />
            )}
            {esCompu && elegido && (
              <DetalleEquipo key={elegido.id} equipo={elegido} onCambio={aplicarCambio} onGuardado={guardado} enPanel />
            )}
          </div>
        </>
      )}
      {vista === 'equipos' && agregando && (
        <Dialogo titulo={t('inventario.nuevo.titulo')} lateral onCerrar={() => setAgregando(false)}>
          <FormularioEquipo onAgregado={() => guardado(t('inventario.nuevo.agregado'))} onCancelar={() => setAgregando(false)} />
        </Dialogo>
      )}
      {/* Mantiene la dirección con un equipo que existe: si se quitó, vuelve a la lista. */}
      <LimpiarDireccion invalida={carga.estado === 'listo' && params.has('equipo') && !enDireccion} onLimpiar={() => setParams({}, { replace: true })} />
    </div>
  )
}

function LimpiarDireccion({ invalida, onLimpiar }: { invalida: boolean; onLimpiar: () => void }) {
  useEffect(() => {
    if (invalida) onLimpiar()
  }, [invalida, onLimpiar])
  return null
}

function conCambios(e: EquipoInventario, cambios: Record<number, EstadoUnidad>): EquipoInventario {
  return { ...e, unidades: e.unidades.map((u) => ({ ...u, status: cambios[u.id] ?? u.status })) }
}

function Lista({ equipos, idElegido }: { equipos: EquipoInventario[]; idElegido: number | null }) {
  const { t } = useTranslation('catalogo')
  return (
    <div className={estilos.tabla}>
      <div className={estilos.encabezadoTabla} aria-hidden="true">
        <span>{t('inventario.columnas.equipo')}</span>
        <span>{t('inventario.columnas.total')}</span>
        <span>{t('inventario.columnas.disponibles')}</span>
        <span>{t('inventario.columnas.mantenimiento')}</span>
      </div>
      <ul className={estilos.listaEquipos}>
        {equipos.map((e) => (
          <FilaEquipo key={e.id} equipo={e} elegida={e.id === idElegido} />
        ))}
      </ul>
    </div>
  )
}

function FilaEquipo({ equipo: e, elegida }: { equipo: EquipoInventario; elegida: boolean }) {
  const { t } = useTranslation('catalogo')
  const id = useId()
  const conteo = contarEquipo(e)
  return (
    <li className={`${estilos.filaEquipo} ${elegida ? estilos.elegida : ''}`} aria-labelledby={`${id}-nombre`}>
      <Link to={{ search: `?equipo=${e.id}` }} className={estilos.enlaceFila} aria-current={elegida ? 'true' : undefined}>
        <span className={estilos.celdaEquipo}>
          <strong id={`${id}-nombre`}>{e.name}</strong>
          <span className={estilos.categoria}>
            {e.category ?? t('inventario.sinCategoria')} · {t(conNumero(e) ? 'inventario.conNumero' : 'inventario.sinNumero')}
          </span>
          {e.publicado === false && <span className={estilos.noPublicado}>{t('inventario.noPublicado')}</span>}
        </span>
        <span className={`numeros ${estilos.numero}`} aria-hidden="true">
          {conteo.total}
        </span>
        <span className={`numeros ${estilos.numero} ${estilos.disponibles}`} aria-hidden="true">
          {conteo.disponibles}
        </span>
        <span className={`numeros ${estilos.numero} ${estilos.apagado}`} aria-hidden="true">
          {conteo.mantenimiento}
        </span>
        <span className="solo-lector">{t('inventario.contador', conteo)}</span>
      </Link>
    </li>
  )
}

interface DetalleProps {
  equipo: EquipoInventario
  onCambio: (id: number, estado: EstadoUnidad) => void
  onGuardado: (aviso: string) => void
  enPanel?: boolean
}

function DetalleEquipo({ equipo, onCambio, onGuardado, enPanel = false }: DetalleProps) {
  const { t } = useTranslation('catalogo')
  const id = useId()
  const conteo = contarEquipo(equipo)
  const Titulo = enPanel ? 'h2' : 'h1'
  return (
    <section className={estilos.detalle} aria-labelledby={`${id}-nombre`}>
      <div className={estilos.cabeceraDetalle}>
        <div className={estilos.textoDetalle}>
          <Titulo id={`${id}-nombre`} className={estilos.nombre}>
            {equipo.name}
          </Titulo>
          <p className={estilos.categoria}>
            {equipo.category ?? t('inventario.sinCategoria')} · {t(conNumero(equipo) ? 'inventario.conNumero' : 'inventario.sinNumero')}
            {equipo.publicado === false && <span className={estilos.noPublicado}>{t('inventario.noPublicado')}</span>}
          </p>
          <p className={`numeros ${estilos.contador}`}>{t('inventario.contador', conteo)}</p>
        </div>
        <Publicar equipo={equipo} onGuardado={onGuardado} />
      </div>
      {equipo.unidades.length > 0 && (
        <div className={estilos.bloqueUnidades}>
          <h3 className={estilos.subtitulo}>{t('inventario.unidadesN', { count: equipo.unidades.length })}</h3>
          <ul className={estilos.unidades}>
            {equipo.unidades.map((u, i) => (
              <li key={u.id}>
                <FilaUnidad unidad={u} numero={numeroDeUnidad(u.name, i)} onCambio={onCambio} onGuardado={onGuardado} />
              </li>
            ))}
          </ul>
        </div>
      )}
      {conNumero(equipo) ? (
        <AgregarUnidades productoId={equipo.id} onGuardado={onGuardado} />
      ) : (
        (equipo.lotes ?? []).map((l) => <CantidadLote key={l.id} lote={l} onGuardado={onGuardado} />)
      )}
    </section>
  )
}

type ErrorGuardar = 'sinPermiso' | 'generico' | 'enUso'

function FilaUnidad({
  unidad,
  numero,
  onCambio,
  onGuardado,
}: {
  unidad: UnidadInventario
  numero: string
  onCambio: (id: number, estado: EstadoUnidad) => void
  onGuardado: (aviso: string) => void
}) {
  const { t } = useTranslation(['catalogo', 'common'])
  const id = useId()
  const [pendiente, setPendiente] = useState<EstadoUnidad | null>(null)
  // Estado que se está guardando: el select lo muestra y todo queda bloqueado hasta que termine.
  const [guardandoEstado, setGuardandoEstado] = useState<EstadoUnidad | null>(null)
  const guardando = guardandoEstado !== null
  const refLista = useRef<HTMLSelectElement>(null)
  const devolverFoco = useRef(false)
  // Al terminar de guardar, el foco vuelve al select (DESIGN.md §10, uso con teclado).
  useEffect(() => {
    if (devolverFoco.current && guardandoEstado === null) {
      devolverFoco.current = false
      refLista.current?.focus()
    }
  }, [guardandoEstado])
  const [error, setError] = useState<ErrorGuardar | null>(null)
  const etiqueta = t('catalogo:inventario.unidad', { numero })

  const guardar = async (estado: EstadoUnidad) => {
    if (guardando) return // sin doble toque (DESIGN.md §7)
    setGuardandoEstado(estado)
    setError(null)
    try {
      await cambiarEstadoUnidad(unidad.id, estado)
      onCambio(unidad.id, estado)
    } catch (e) {
      setError(e instanceof SinPermisoError ? 'sinPermiso' : 'generico')
    } finally {
      devolverFoco.current = true
      setGuardandoEstado(null)
      setPendiente(null)
    }
  }

  // Quitar la unidad (spec 02d CA-6): pide confirmar; con historial o en un kit, la base no deja.
  const [quitando, setQuitando] = useState<'confirmar' | 'guardando' | null>(null)
  const refQuitar = useRef<HTMLDivElement>(null)
  // Si falla al quitar, la confirmación se cierra: el foco vuelve a "Quitar" cuando ya está habilitado.
  const devolverFocoQuitar = useRef(false)
  useEffect(() => {
    if (devolverFocoQuitar.current && quitando === null) {
      devolverFocoQuitar.current = false
      refQuitar.current?.querySelector('button')?.focus()
    }
  }, [quitando])
  const quitar = async () => {
    if (quitando === 'guardando') return
    setQuitando('guardando')
    setError(null)
    try {
      await quitarUnidad(unidad.id)
      onGuardado(t('catalogo:inventario.unidadQuitada'))
    } catch (e) {
      setError(
        e instanceof ErrorInventario && e.codigo === 'in_use'
          ? 'enUso'
          : e instanceof ErrorInventario && e.codigo === 'sin_permiso'
            ? 'sinPermiso'
            : 'generico',
      )
      devolverFocoQuitar.current = true
      setQuitando(null)
    }
  }

  const elegir = (estado: EstadoUnidad) => {
    if (estado === unidad.status) return
    if ((ESTADOS_QUE_SACAN as readonly EstadoUnidad[]).includes(estado)) setPendiente(estado)
    else void guardar(estado)
  }

  // "Ocupado" no se pone a mano (lo ponen las reservas); si la unidad está así, se muestra sin poder elegirlo,
  // pero el admin sí puede pasarla a otro estado.
  // [PROVISIONAL] C decide si Ocupado lo maneja solo la reserva
  const opciones: EstadoUnidad[] = unidad.status === 'occupied' ? ['occupied', ...ESTADOS_EDITABLES] : [...ESTADOS_EDITABLES]

  return (
    <div className={estilos.unidad} role="group" aria-label={etiqueta}>
      <div className={estilos.datosUnidad}>
        <span className={estilos.numeroUnidad}>{etiqueta}</span>
        <span className={estilos.serie}>
          <span>{t('catalogo:inventario.serie')}: </span>
          <span>{unidad.serial_number ?? '—'}</span>
        </span>
        <EtiquetaUnidad estado={unidad.status} />
      </div>
      <label className={estilos.campoEstado}>
        <span className={estilos.etiquetaEstado}>{t('catalogo:inventario.estado')}</span>
        <select
          ref={refLista}
          className={estilos.selectorEstado}
          value={guardandoEstado ?? pendiente ?? unidad.status}
          disabled={guardando}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(e) => elegir(e.target.value as EstadoUnidad)}
        >
          {opciones.map((estado) => (
            <option key={estado} value={estado} disabled={estado === 'occupied'}>
              {t(`common:estados.unidad.${estado}`)}
            </option>
          ))}
        </select>
      </label>
      <div ref={refQuitar}>
        <Boton
          variante="secundario"
          aria-label={t('catalogo:inventario.quitarUnidad', { numero })}
          disabled={guardando || quitando === 'guardando'}
          onClick={() => setQuitando('confirmar')}
        >
          <span className={estilos.conIcono}>
            <Icono nombre="delete" tamano={20} />
            {t('catalogo:inventario.quitar')}
          </span>
        </Boton>
      </div>
      {quitando && (
        <Dialogo titulo={etiqueta} onCerrar={() => quitando !== 'guardando' && setQuitando(null)}>
          <p>{t('catalogo:inventario.confirmarQuitar', { numero })}</p>
          <div className={estilos.botonesConfirmar}>
            <Boton
              variante="peligro"
              cargando={quitando === 'guardando'}
              textoCargando={t('catalogo:inventario.guardando')}
              onClick={() => void quitar()}
            >
              {t('catalogo:inventario.siQuitar')}
            </Boton>
            <Boton variante="secundario" data-autofocus disabled={quitando === 'guardando'} onClick={() => setQuitando(null)}>
              {t('catalogo:inventario.cancelar')}
            </Boton>
          </div>
        </Dialogo>
      )}
      {guardando && (
        <p className={estilos.ayuda} role="status">
          {t('catalogo:inventario.guardando')}
        </p>
      )}
      {pendiente && (
        <Dialogo titulo={etiqueta} onCerrar={() => !guardando && setPendiente(null)}>
          <p>
            {t('catalogo:inventario.confirmar', { numero, estado: t(`common:estados.unidad.${pendiente}`) })}
          </p>
          <div className={estilos.botonesConfirmar}>
            <Boton
              variante="peligro"
              cargando={guardando}
              textoCargando={t('catalogo:inventario.guardando')}
              onClick={() => void guardar(pendiente)}
            >
              {/* Boton mete los children en un solo span: este span separa y centra la equis (sin tocar Boton). */}
              <span className={estilos.conIcono}>
                <IconoEquis />
                {t('catalogo:inventario.siMarcar')}
              </span>
            </Boton>
            <Boton variante="secundario" data-autofocus disabled={guardando} onClick={() => setPendiente(null)}>
              {t('catalogo:inventario.cancelar')}
            </Boton>
          </div>
        </Dialogo>
      )}
      {error && (
        <p id={`${id}-error`} className={estilos.error} role="alert">
          <span aria-hidden="true">⚠ </span>
          {t(
            error === 'enUso'
              ? 'catalogo:inventario.errores.in_use_unidad'
              : error === 'sinPermiso'
                ? 'catalogo:inventario.errorSinPermiso'
                : 'catalogo:inventario.errorGuardar',
          )}
        </p>
      )}
    </div>
  )
}
