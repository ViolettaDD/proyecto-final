// Carril C. Carrito único de la app: lo leen la barra de arriba, el carrito y la revisión.
// Se guarda en la tabla carts, así que sobrevive a cerrar la sesión y nunca se vacía solo (RN-08).
// No aparta inventario (P-07). El cierre de sesión por 1 h de inactividad es del carril A (P-33).
import { useEffect, useSyncExternalStore } from 'react'
import { useSession } from '../../app/AuthProvider'
import { guardarCarrito, leerCarrito } from './api'
import type { Carrito, ItemCarrito } from './tipos'

export const CARRITO_VACIO: Carrito = { items: [], inicio: null, fin: null, nota: '' }

export interface EstadoCarrito {
  estado: 'cargando' | 'listo' | 'error'
  carrito: Carrito
}

interface Almacen {
  leer: () => Promise<Carrito | null>
  guardar: (c: Carrito) => Promise<void>
}

let actual: EstadoCarrito = { estado: 'cargando', carrito: CARRITO_VACIO }
let clave: string | null = null
let almacen: Almacen | null = null
let cola: Promise<unknown> = Promise.resolve()
const oyentes = new Set<() => void>()

function poner(nuevo: EstadoCarrito) {
  actual = nuevo
  oyentes.forEach((avisar) => avisar())
}

/** PR-05: la sesión simulada no tiene usuario en la base, así que su carrito vive solo en la pestaña. */
const almacenSimulado: Almacen = {
  leer: async () => JSON.parse(sessionStorage.getItem('carrito-simulado') ?? 'null') as Carrito | null,
  guardar: async (c) => sessionStorage.setItem('carrito-simulado', JSON.stringify(c)),
}

/** Conecta el carrito con quien tiene la sesión. Al cambiar de cuenta se descarta el anterior. */
export function conectarCarrito(usuarioId: string | null, simulada = false) {
  if (clave === usuarioId) return
  clave = usuarioId
  almacen = !usuarioId
    ? null
    : simulada
      ? almacenSimulado
      : { leer: () => leerCarrito(usuarioId), guardar: (c) => guardarCarrito(usuarioId, c) }
  poner({ estado: 'cargando', carrito: CARRITO_VACIO })
  if (almacen) void recargarCarrito()
}

export function recargarCarrito(): Promise<void> {
  const mio = almacen
  const tarea = cola.then(async () => {
    if (!mio || mio !== almacen) return
    try {
      const carrito = (await mio.leer()) ?? CARRITO_VACIO
      if (mio === almacen) poner({ estado: 'listo', carrito })
    } catch {
      if (mio === almacen) poner({ ...actual, estado: 'error' })
    }
  })
  cola = tarea
  return tarea
}

/** Cambia el carrito. Los cambios van en fila y parten de lo guardado, para no pisar otra pestaña. */
export function cambiarCarrito(cambio: (c: Carrito) => Carrito): Promise<void> {
  const mio = almacen
  if (!mio) return Promise.reject(new Error('carrito sin sesión'))
  const tarea = cola.then(async () => {
    const nuevo = cambio((await mio.leer()) ?? CARRITO_VACIO)
    await mio.guardar(nuevo)
    if (mio === almacen) poner({ estado: 'listo', carrito: nuevo })
  })
  cola = tarea.catch(() => undefined)
  return tarea
}

/** Una unidad o un kit no se repite; las cantidades se suman. */
export function sumarItem(items: readonly ItemCarrito[], nuevo: ItemCarrito): ItemCarrito[] {
  const i = items.findIndex((x) => x.kind === nuevo.kind && x.id === nuevo.id)
  if (i === -1) return [...items, nuevo]
  if (nuevo.kind !== 'stock_item') return [...items]
  return items.map((x, n) => (n === i ? { ...x, quantity: x.quantity + nuevo.quantity } : x))
}

const suscribir = (avisar: () => void) => {
  oyentes.add(avisar)
  return () => void oyentes.delete(avisar)
}

export function useCarrito(): EstadoCarrito {
  const { usuario, simulada, rol } = useSession()
  const id = rol === 'student' ? (usuario?.id ?? null) : null
  useEffect(() => conectarCarrito(id, simulada), [id, simulada])
  return useSyncExternalStore(suscribir, () => actual)
}
