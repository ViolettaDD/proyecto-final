// Carril B (spec 02c). Lógica sin pantalla para editar los artículos de una solicitud.
// La validación real la hace public.admin_update_reservation_items en la base.
import type { ArticuloSolicitud } from './solicitudes'

/** Formato de create_request / admin_update_reservation_items. Un espacio es 'kit'. */
export type TipoArticulo = 'asset' | 'stock_item' | 'kit'

export interface ArticuloPayload {
  kind: TipoArticulo
  id: number
  quantity: number
}

/** Un artículo de la lista que se está editando. */
export interface ArticuloEditable extends ArticuloPayload {
  nombre: string
  /** "2" en "Unidad: 2" (solo unidades numeradas). */
  unidad: string | null
  imagen: string | null
  esEspacio: boolean
}

/** Una fila de v_reservation_items tal como viene en v_admin_requests.items (con sus ids). */
export interface ArticuloConIds extends ArticuloSolicitud {
  asset_id?: number | null
  stock_item_id?: number | null
  kit_id?: number | null
}

export const CODIGOS_EDICION = [
  'not_allowed',
  'not_found',
  'not_editable',
  'invalid_items',
  'empty_items',
  'unavailable',
  'red',
] as const
export type CodigoEdicion = (typeof CODIGOS_EDICION)[number]

export type MotivoNoDisponible = 'not_bookable' | 'occupied' | 'insufficient' | 'schedule'
export interface ProblemaArticulo {
  kind: TipoArticulo
  id: number
  reason: MotivoNoDisponible
}

export class ErrorEdicion extends Error {
  readonly codigo: CodigoEdicion
  /** Solo con 'unavailable': qué artículo y por qué. */
  readonly detalle: ProblemaArticulo[]

  constructor(codigo: CodigoEdicion, detalle: ProblemaArticulo[] = []) {
    super(`catalogo.${codigo}`)
    this.name = 'ErrorEdicion'
    this.codigo = codigo
    this.detalle = detalle
  }
}

/** supabase-js deja el message de Postgres en `message` y el detail en `details`. */
export function errorDeEdicion(error: unknown): ErrorEdicion {
  if (error instanceof ErrorEdicion) return error
  const e = (typeof error === 'object' && error !== null ? error : {}) as { message?: unknown; details?: unknown }
  const mensaje = typeof e.message === 'string' ? e.message : ''
  // Sin permiso de ejecutar la función (la sesión simulada consulta como anon, PR-05).
  if (/permission denied/i.test(mensaje)) return new ErrorEdicion('not_allowed')
  const codigo = mensaje.startsWith('catalogo.') ? mensaje.slice('catalogo.'.length) : ''
  if (!(CODIGOS_EDICION as readonly string[]).includes(codigo) || codigo === 'red') return new ErrorEdicion('red')
  let detalle: ProblemaArticulo[] = []
  if (codigo === 'unavailable' && typeof e.details === 'string') {
    try {
      const leido: unknown = JSON.parse(e.details)
      if (Array.isArray(leido)) detalle = leido as ProblemaArticulo[]
    } catch {
      detalle = []
    }
  }
  return new ErrorEdicion(codigo as CodigoEdicion, detalle)
}

/** DE-24: solo se editan las reservas En espera y las Aprobadas. */
export const ESTADOS_EDITABLES = ['pending', 'approved'] as const
export const esEditable = (estado: string) => (ESTADOS_EDITABLES as readonly string[]).includes(estado)

export const claveDe = (a: Pick<ArticuloPayload, 'kind' | 'id'>) => `${a.kind}:${a.id}`

/** Los artículos de la solicitud, en el formato que se edita. Si un lote viene repetido, se suma. */
export function desdeSolicitud(items: readonly ArticuloConIds[]): ArticuloEditable[] {
  const lista: ArticuloEditable[] = []
  for (const i of items) {
    const kind: TipoArticulo | null = i.asset_id ? 'asset' : i.stock_item_id ? 'stock_item' : i.kit_id ? 'kit' : null
    const id = i.asset_id ?? i.stock_item_id ?? i.kit_id
    if (!kind || !id) continue
    const repetido = lista.find((a) => a.kind === kind && a.id === id)
    if (repetido) {
      repetido.quantity += kind === 'stock_item' ? i.quantity : 0
      continue
    }
    lista.push({
      kind,
      id,
      quantity: kind === 'stock_item' ? i.quantity : 1,
      nombre: i.name,
      unidad: i.unit_label,
      imagen: i.image_url,
      esEspacio: i.kind === 'space',
    })
  }
  return lista
}

export function aPayload(lista: readonly ArticuloEditable[]): ArticuloPayload[] {
  return lista.map(({ kind, id, quantity }) => ({ kind, id, quantity }))
}

export function hayCambios(original: readonly ArticuloEditable[], actual: readonly ArticuloEditable[]): boolean {
  const firma = (l: readonly ArticuloEditable[]) =>
    l
      .map((a) => `${claveDe(a)}x${a.quantity}`)
      .sort()
      .join('|')
  return firma(original) !== firma(actual)
}
