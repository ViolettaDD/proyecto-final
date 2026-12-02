// Carril B → C. Único punto por el que B manda algo al carrito (docs/arquitectura.md, "Carril B").
// El cuerpo lo puso el carril C, como pedía el contrato; las pantallas de B no cambian.
// Todo el carrito comparte un periodo (RN-05): el de lo último que se agregó. Si algo deja de estar libre en
// las fechas nuevas, el carrito lo marca; nunca lo quita solo (RN-08).
import { cambiarCarrito, sumarItem } from '../reservas/carrito'

/** Igual que una fila de reservation_items (carril C). Un espacio es tipo 'kit'. */
export interface ArticuloParaCarrito {
  tipo: 'asset' | 'stock_item' | 'kit'
  id: number
  cantidad: number
  /** ISO 8601, la misma franja que viaja en la URL (?inicio&fin). */
  inicio: string
  fin: string
}

export function agregarAlCarrito({ tipo, id, cantidad, inicio, fin }: ArticuloParaCarrito): Promise<void> {
  return cambiarCarrito((c) => ({ ...c, inicio, fin, items: sumarItem(c.items, { kind: tipo, id, quantity: cantidad }) }))
}
