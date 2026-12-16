// Carril B (spec 02c §6). "Agregar artículo" en Editar artículos: busca con search_availability (C) en la franja
// de la reserva. Un equipo con unidades pide elegir una (CuadrosUnidad); uno sin número, la cantidad (Contador);
// un kit o un espacio se agrega directo.
// [PROVISIONAL] search_availability no descuenta esta misma reserva: en una Aprobada, lo que ya tiene puede verse
// ocupado. La validación final la hace admin_update_reservation_items con p_exclude.
import { useId, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Boton } from '../../components/Boton'
import { Cargando } from '../../components/EstadosPantalla'
import { cargarEquipo, type DetalleEquipo } from './api'
import { Contador } from './Contador'
import { CuadrosUnidad, type CuadroUnidad } from './CuadrosUnidad'
import { claveDe, type ArticuloEditable } from './editarSolicitud'
import { numeroDeUnidad } from './estadoArticulo'
import { IconoBuscar } from './Iconos'
import { buscarParaAgregar, type FilaDisponible } from './solicitudesApi'
import estilos from './Solicitudes.module.css'

interface Props {
  franja: { inicio: string; fin: string }
  /** Lo que ya está en la lista (no se ofrece dos veces). */
  enLista: ReadonlySet<string>
  /** `tope`: lo libre de un lote sin número en la franja, para su contador. */
  onAgregar: (articulo: ArticuloEditable, tope?: number) => void
}

type Busqueda = { estado: 'nada' } | { estado: 'buscando' } | { estado: 'error' } | { estado: 'listo'; filas: FilaDisponible[] }

export function AgregarArticulo({ franja, enLista, onAgregar }: Props) {
  const { t } = useTranslation('catalogo')
  const id = useId()
  const [texto, setTexto] = useState('')
  const [busqueda, setBusqueda] = useState<Busqueda>({ estado: 'nada' })
  const [elegido, setElegido] = useState<{ fila: FilaDisponible; detalle: DetalleEquipo | null } | null>(null)

  async function buscar(evento: FormEvent) {
    evento.preventDefault()
    if (!texto.trim()) return
    setElegido(null)
    setBusqueda({ estado: 'buscando' })
    try {
      setBusqueda({ estado: 'listo', filas: await buscarParaAgregar(franja, texto) })
    } catch {
      setBusqueda({ estado: 'error' })
    }
  }

  async function elegir(fila: FilaDisponible) {
    if (fila.kind !== 'product') {
      onAgregar({
        kind: 'kit',
        id: fila.item_id,
        quantity: 1,
        nombre: fila.name,
        unidad: null,
        imagen: null,
        esEspacio: fila.kind === 'space',
      })
      return
    }
    setElegido({ fila, detalle: null })
    try {
      setElegido({ fila, detalle: await cargarEquipo(fila.item_id) })
    } catch {
      setBusqueda({ estado: 'error' })
      setElegido(null)
    }
  }

  const yaEsta = (f: FilaDisponible) =>
    f.kind !== 'product' && enLista.has(claveDe({ kind: 'kit', id: f.item_id }))

  return (
    <section className={estilos.seccion} aria-labelledby={`${id}-titulo`}>
      <h2 id={`${id}-titulo`} className={estilos.rotulo}>
        {t('admin.editar.agregar')}
      </h2>
      <form className={estilos.buscador} role="search" onSubmit={(e) => void buscar(e)}>
        <label className={estilos.campoBuscar}>
          <span className="solo-lector">{t('admin.editar.buscar')}</span>
          <IconoBuscar />
          <input
            type="search"
            className={estilos.entradaBuscar}
            placeholder={t('admin.editar.buscarPlaceholder')}
            aria-describedby={`${id}-ayuda`}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
          />
        </label>
        <Boton type="submit" variante="secundario" cargando={busqueda.estado === 'buscando'} textoCargando={t('admin.editar.buscarBoton')}>
          {t('admin.editar.buscarBoton')}
        </Boton>
      </form>
      <p id={`${id}-ayuda`} className={estilos.secundario}>
        {t('admin.editar.ayudaBuscar')}
      </p>

      {busqueda.estado === 'error' && (
        <p className={estilos.error} role="alert">
          {t('admin.editar.errorBusqueda')}
        </p>
      )}
      {busqueda.estado === 'listo' && busqueda.filas.length === 0 && <p>{t('admin.editar.sinResultados')}</p>}
      {busqueda.estado === 'listo' && busqueda.filas.length > 0 && (
        <ul className={estilos.resultados}>
          {busqueda.filas.map((f) => {
            const libre = f.free_units > 0
            const repetido = yaEsta(f)
            return (
              <li key={`${f.kind}:${f.item_id}`}>
                <button
                  type="button"
                  className={estilos.resultado}
                  disabled={!libre || repetido}
                  aria-pressed={elegido?.fila.item_id === f.item_id && f.kind === 'product'}
                  onClick={() => void elegir(f)}
                >
                  <span>{f.name}</span>
                  <span className={`numeros ${estilos.secundario}`}>
                    {repetido
                      ? t('admin.editar.yaEsta')
                      : libre
                        ? t('admin.editar.libres', { count: f.free_units })
                        : t('admin.editar.noLibre')}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {elegido && !elegido.detalle && <Cargando tarjetas={1} />}
      {elegido?.detalle && (
        <ElegirEquipo
          key={elegido.fila.item_id}
          fila={elegido.fila}
          detalle={elegido.detalle}
          enLista={enLista}
          onAgregar={(a, tope) => {
            onAgregar(a, tope)
            setElegido(null)
          }}
        />
      )}
    </section>
  )
}

function ElegirEquipo({
  fila,
  detalle,
  enLista,
  onAgregar,
}: {
  fila: FilaDisponible
  detalle: DetalleEquipo
  enLista: ReadonlySet<string>
  onAgregar: (a: ArticuloEditable, tope?: number) => void
}) {
  const { t } = useTranslation('catalogo')
  const nombre = detalle.equipo.name ?? fila.name
  const estadoEnFranja = new Map((fila.units ?? []).map((u) => [u.asset_id, u.status]))
  const cuadros: CuadroUnidad[] = detalle.unidades.map((u, i) => {
    const st = estadoEnFranja.get(u.id) ?? u.status
    const ocupada = st !== 'available' || enLista.has(claveDe({ kind: 'asset', id: u.id }))
    return {
      id: u.id,
      numero: numeroDeUnidad(u.name, i),
      estado: st === 'maintenance' ? 'maintenance' : ocupada ? 'occupied' : 'available',
    }
  })
  const lote = detalle.stock
  const libresLote = Math.max(0, Math.min(lote?.quantity ?? 0, fila.free_units))
  const [unidad, setUnidad] = useState<number | null>(null)
  const [cantidad, setCantidad] = useState(1)
  const loteEnLista = lote ? enLista.has(claveDe({ kind: 'stock_item', id: lote.id })) : false

  const agregar = () => {
    if (cuadros.length > 0 && unidad !== null) {
      const i = cuadros.findIndex((c) => c.id === unidad)
      onAgregar({
        kind: 'asset',
        id: unidad,
        quantity: 1,
        nombre,
        unidad: cuadros[i]?.numero ?? null,
        imagen: null,
        esEspacio: false,
      })
    } else if (lote) {
      onAgregar(
        { kind: 'stock_item', id: lote.id, quantity: Math.min(cantidad, libresLote), nombre, unidad: null, imagen: null, esEspacio: false },
        libresLote,
      )
    }
  }

  const puede = cuadros.length > 0 ? unidad !== null : lote !== null && !loteEnLista && libresLote > 0

  return (
    <div className={estilos.caja}>
      {cuadros.length > 0 ? (
        <CuadrosUnidad unidades={cuadros} nombreEquipo={nombre} elegida={unidad} onElegir={setUnidad} />
      ) : (
        lote &&
        (loteEnLista ? (
          <p>{t('admin.editar.yaEsta')}</p>
        ) : (
          libresLote > 0 && <Contador valor={Math.min(cantidad, libresLote)} max={libresLote} onCambio={setCantidad} />
        ))
      )}
      <Boton variante="secundario" ancho disabled={!puede} onClick={agregar}>
        {t('admin.editar.agregarEste')}
      </Boton>
    </div>
  )
}
