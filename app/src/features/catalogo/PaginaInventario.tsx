// Carril B. Inventario del administrador (spec 02, CA-16 a CA-19; D-31, RN-24, RN-25, RN-38).
// Lista de equipos con contador (total / disponibles / en mantenimiento), buscador, unidades de cada
// equipo y cambio de estado. Dañado y Extraviado piden confirmar y sacan la unidad del catálogo.
// Si la base no deja guardar (sesión simulada o sin rol admin), avisa y la pantalla sigue (DESIGN.md §9).
// Spec 02d: agregar equipo, agregar unidades, cambiar cantidad, quitar una unidad y quitar del catálogo.
// Después de cada cambio se vuelve a cargar todo y el aviso queda arriba (role="status").
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Boton } from '../../components/Boton'
import { Cargando, ErrorPantalla, Vacio } from '../../components/EstadosPantalla'
import type { EstadoUnidad } from '../../lib/estados'
import { AccionesEquipo } from './AccionesEquipo'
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
import estilos from './PaginaInventario.module.css'

export function PaginaInventario() {
  const { t } = useTranslation('catalogo')
  const carga = useCarga('inventario', cargarInventario)
  const [consulta, setConsulta] = useState('')
  // Cambios guardados en esta sesión: unidad → estado nuevo (sin volver a cargar todo).
  const [cambios, setCambios] = useState<Record<number, EstadoUnidad>>({})
  const aplicarCambio = useCallback((id: number, estado: EstadoUnidad) => setCambios((c) => ({ ...c, [id]: estado })), [])
  const [agregando, setAgregando] = useState(false)
  // Al cerrar el formulario (cancelar o guardar) el foco vuelve a "Agregar equipo" (DESIGN.md §10).
  const refAgregar = useRef<HTMLDivElement>(null)
  const cerroFormulario = useRef(false)
  useEffect(() => {
    if (!agregando && cerroFormulario.current) {
      cerroFormulario.current = false
      refAgregar.current?.querySelector('button')?.focus()
    }
  }, [agregando, carga.estado])
  const [aviso, setAviso] = useState<string | null>(null)
  const { reintentar } = carga
  const guardado = useCallback(
    (texto: string) => {
      setAviso(texto)
      setAgregando((a) => {
        if (a) cerroFormulario.current = true
        return false
      })
      reintentar()
    },
    [reintentar],
  )

  // Spec 02e: la misma página alterna entre equipos y kits/espacios (aria-pressed).
  const [vista, setVista] = useState<'equipos' | 'kits'>('equipos')

  return (
    <div className={estilos.pagina}>
      <h1>{t('inventario.titulo')}</h1>
      <div className={estilos.alternar} role="group" aria-label={t('kits.vista.etiqueta')}>
        {(['equipos', 'kits'] as const).map((v) => (
          <Boton
            key={v}
            variante="secundario"
            aria-pressed={vista === v}
            className={vista === v ? estilos.alternarActivo : undefined}
            onClick={() => {
              if (vista === v) return
              setAviso(null)
              setAgregando(false)
              setVista(v)
            }}
          >
            {t(`kits.vista.${v}`)}
          </Boton>
        ))}
      </div>
      <p className={estilos.aviso} role="status">
        {aviso}
      </p>
      {vista === 'kits' && (
        <SeccionKits
          equipos={carga.estado === 'listo' ? carga.datos : []}
          errorEquipos={carga.estado === 'error'}
          onAviso={setAviso}
        />
      )}
      {vista === 'equipos' && (agregando ? (
        <FormularioEquipo
          onAgregado={() => guardado(t('inventario.nuevo.agregado'))}
          onCancelar={() => {
            cerroFormulario.current = true
            setAgregando(false)
          }}
        />
      ) : (
        <div ref={refAgregar}>
          <Boton
            onClick={() => {
              setAviso(null)
              setAgregando(true)
            }}
          >
            {t('inventario.agregar')}
          </Boton>
        </div>
      ))}
      {vista === 'equipos' && carga.estado === 'cargando' && <Cargando tarjetas={4} />}
      {vista === 'equipos' && carga.estado === 'error' && (
        <ErrorPantalla mensaje={t('inventario.error')} onReintentar={carga.reintentar} />
      )}
      {vista === 'equipos' && carga.estado === 'listo' && (
        <>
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
          <Lista
            equipos={carga.datos.filter((e) => normalizar(e.name).includes(normalizar(consulta)))}
            cambios={cambios}
            onCambio={aplicarCambio}
            onGuardado={guardado}
            onVerTodo={() => setConsulta('')}
          />
        </>
      )}
    </div>
  )
}

interface ListaProps {
  equipos: EquipoInventario[]
  cambios: Record<number, EstadoUnidad>
  onCambio: (id: number, estado: EstadoUnidad) => void
  onGuardado: (aviso: string) => void
  onVerTodo: () => void
}

function Lista({ equipos, cambios, onCambio, onGuardado, onVerTodo }: ListaProps) {
  const { t } = useTranslation('catalogo')
  if (equipos.length === 0) return <Vacio mensaje={t('inventario.vacio')} textoAccion={t('inventario.verTodo')} onAccion={onVerTodo} />
  return (
    <ul className={estilos.lista}>
      {equipos.map((e) => (
        <TarjetaEquipo
          key={e.id}
          equipo={{ ...e, unidades: e.unidades.map((u) => ({ ...u, status: cambios[u.id] ?? u.status })) }}
          onCambio={onCambio}
          onGuardado={onGuardado}
        />
      ))}
    </ul>
  )
}

interface TarjetaProps {
  equipo: EquipoInventario
  onCambio: (id: number, estado: EstadoUnidad) => void
  onGuardado: (aviso: string) => void
}

function TarjetaEquipo({ equipo, onCambio, onGuardado }: TarjetaProps) {
  const { t } = useTranslation('catalogo')
  const id = useId()
  const [abierto, setAbierto] = useState(false)
  const conteo = contarEquipo(equipo)
  return (
    <li className={estilos.tarjeta} aria-labelledby={`${id}-nombre`}>
      <div className={estilos.encabezado}>
        <h2 id={`${id}-nombre`} className={estilos.nombre}>
          {equipo.name}
        </h2>
        {equipo.category && <p className={estilos.categoria}>{equipo.category}</p>}
        <p className={`numeros ${estilos.contador}`}>{t('inventario.contador', conteo)}</p>
      </div>
      <AccionesEquipo equipo={equipo} onGuardado={onGuardado} />
      {equipo.unidades.length > 0 && (
        <Boton
          variante="secundario"
          aria-expanded={abierto}
          aria-controls={`${id}-unidades`}
          onClick={() => setAbierto((a) => !a)}
        >
          {t('inventario.verUnidades', { count: equipo.unidades.length })}
        </Boton>
      )}
      {abierto && (
        <ul id={`${id}-unidades`} className={estilos.unidades}>
          {equipo.unidades.map((u, i) => (
            <li key={u.id}>
              <FilaUnidad unidad={u} numero={numeroDeUnidad(u.name, i)} onCambio={onCambio} onGuardado={onGuardado} />
            </li>
          ))}
        </ul>
      )}
    </li>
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
        {unidad.serial_number && (
          <span className={estilos.serie}>
            <span className="solo-lector">{t('catalogo:inventario.serie')}: </span>
            <span>{unidad.serial_number}</span>
          </span>
        )}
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
          variante="texto"
          aria-label={t('catalogo:inventario.quitarUnidad', { numero })}
          disabled={guardando || quitando === 'guardando'}
          onClick={() => setQuitando('confirmar')}
        >
          {t('catalogo:inventario.quitar')}
        </Boton>
      </div>
      {quitando && (
        <div className={estilos.confirmar} role="alertdialog" aria-labelledby={`${id}-quitar`}>
          <p id={`${id}-quitar`}>{t('catalogo:inventario.confirmarQuitar', { numero })}</p>
          <div className={estilos.botonesConfirmar}>
            <Boton
              variante="peligro"
              cargando={quitando === 'guardando'}
              textoCargando={t('catalogo:inventario.guardando')}
              onClick={() => void quitar()}
            >
              {t('catalogo:inventario.siQuitar')}
            </Boton>
            <Boton
              variante="secundario"
              autoFocus
              disabled={quitando === 'guardando'}
              onClick={() => {
                setQuitando(null)
                refQuitar.current?.querySelector('button')?.focus()
              }}
            >
              {t('catalogo:inventario.cancelar')}
            </Boton>
          </div>
        </div>
      )}
      {guardando && (
        <p className={estilos.ayuda} role="status">
          {t('catalogo:inventario.guardando')}
        </p>
      )}
      {pendiente && (
        <div className={estilos.confirmar} role="alertdialog" aria-labelledby={`${id}-confirmar`}>
          <p id={`${id}-confirmar`}>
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
            <Boton
              variante="secundario"
              autoFocus
              disabled={guardando}
              onClick={() => {
                setPendiente(null)
                refLista.current?.focus()
              }}
            >
              {t('catalogo:inventario.cancelar')}
            </Boton>
          </div>
        </div>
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
