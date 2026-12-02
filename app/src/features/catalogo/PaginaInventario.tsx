// Carril B. Inventario del administrador (spec 02, CA-16 a CA-19; D-31, RN-24, RN-25, RN-38).
// Lista de equipos con contador (total / disponibles / en mantenimiento), buscador, unidades de cada
// equipo y cambio de estado. Dañado y Extraviado piden confirmar y sacan la unidad del catálogo.
// Si la base no deja guardar (sesión simulada o sin rol admin), avisa y la pantalla sigue (DESIGN.md §9).
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Boton } from '../../components/Boton'
import { Cargando, ErrorPantalla, Vacio } from '../../components/EstadosPantalla'
import type { EstadoUnidad } from '../../lib/estados'
import { normalizar, numeroDeUnidad } from './estadoArticulo'
import { EtiquetaUnidad } from './EtiquetaUnidad'
import { IconoBuscar, IconoEquis } from './Iconos'
import {
  ESTADOS_EDITABLES,
  ESTADOS_QUE_SACAN,
  SinPermisoError,
  cambiarEstadoUnidad,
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

  return (
    <div className={estilos.pagina}>
      <h1>{t('inventario.titulo')}</h1>
      {carga.estado === 'cargando' && <Cargando tarjetas={4} />}
      {carga.estado === 'error' && <ErrorPantalla mensaje={t('inventario.error')} onReintentar={carga.reintentar} />}
      {carga.estado === 'listo' && (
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
  onVerTodo: () => void
}

function Lista({ equipos, cambios, onCambio, onVerTodo }: ListaProps) {
  const { t } = useTranslation('catalogo')
  if (equipos.length === 0) return <Vacio mensaje={t('inventario.vacio')} textoAccion={t('inventario.verTodo')} onAccion={onVerTodo} />
  return (
    <ul className={estilos.lista}>
      {equipos.map((e) => (
        <TarjetaEquipo
          key={e.id}
          equipo={{ ...e, unidades: e.unidades.map((u) => ({ ...u, status: cambios[u.id] ?? u.status })) }}
          onCambio={onCambio}
        />
      ))}
    </ul>
  )
}

function TarjetaEquipo({ equipo, onCambio }: { equipo: EquipoInventario; onCambio: (id: number, estado: EstadoUnidad) => void }) {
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
              <FilaUnidad unidad={u} numero={numeroDeUnidad(u.name, i)} onCambio={onCambio} />
            </li>
          ))}
        </ul>
      )}
    </li>
  )
}

type ErrorGuardar = 'sinPermiso' | 'generico'

function FilaUnidad({
  unidad,
  numero,
  onCambio,
}: {
  unidad: UnidadInventario
  numero: string
  onCambio: (id: number, estado: EstadoUnidad) => void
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
          {t(error === 'sinPermiso' ? 'catalogo:inventario.errorSinPermiso' : 'catalogo:inventario.errorGuardar')}
        </p>
      )}
    </div>
  )
}
