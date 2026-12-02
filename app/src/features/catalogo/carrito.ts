// Carril B → C. Único punto por el que B manda algo al carrito (docs/arquitectura.md, "Carril B").
// [PENDIENTE carril C] El carrito (tabla carts, RN-08) es de C. Hasta que exista, este adaptador no
// guarda nada: solo deja que la pantalla muestre el aviso "Agregado al carrito". C reemplaza el cuerpo
// de agregarAlCarrito por su carrito real; las pantallas de B no cambian.

/** Igual que una fila de reservation_items (carril C). Un espacio es tipo 'kit'. */
export interface ArticuloParaCarrito {
  tipo: 'asset' | 'stock_item' | 'kit'
  id: number
  cantidad: number
  /** ISO 8601, la misma franja que viaja en la URL (?inicio&fin). */
  inicio: string
  fin: string
}

export async function agregarAlCarrito(articulo: ArticuloParaCarrito): Promise<void> {
  // [PENDIENTE carril C] guardar en el carrito del estudiante.
  void articulo
}
