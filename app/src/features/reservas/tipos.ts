// Carril C. Tipos que publica este carril (docs/arquitectura.md).
// Escritos a mano hasta que se apliquen las migraciones y `npm run db:types` regenere database.ts.
import type { EstadoReserva } from '../../lib/estados'

/** Artículo del carrito, tal cual se guarda en carts.items y se manda a create_request. */
export interface ItemCarrito {
  kind: 'asset' | 'stock_item' | 'kit'
  id: number
  quantity: number
}

/** Un solo periodo para todo el carrito (RN-05). Fechas en ISO 8601. */
export interface Carrito {
  items: ItemCarrito[]
  inicio: string | null
  fin: string | null
  nota: string
}

export type MotivoProblema = 'not_bookable' | 'holiday' | 'schedule' | 'occupied' | 'insufficient'

export interface Solicitud {
  id: number
  code: number
  status: EstadoReserva
  starts_at: string
  ends_at: string
  student_note: string | null
  created_at: string
  status_changed_at: string
  approved_at: string | null
  returned_at: string | null
  cancelled_by: 'student' | 'admin' | null
  cancel_reason: string | null
}

export interface ArticuloReserva {
  id: number
  reservation_id: number
  kind: 'asset' | 'stock_item' | 'kit' | 'space'
  asset_id: number | null
  stock_item_id: number | null
  kit_id: number | null
  quantity: number
  name: string
  unit_label: string | null
  image_url: string | null
}

export type SolicitudConArticulos = Solicitud & { articulos: ArticuloReserva[] }

export const contarArticulos = (items: readonly { quantity: number }[]): number =>
  items.reduce((total, i) => total + i.quantity, 0)
