// Carril B. La fecha elegida viaja en la URL: ?inicio=<ISO>&fin=<ISO> (docs/arquitectura.md, "Carril B").
// Sin estado global: el carril C la lee de la URL en el carrito sin tocar código de B.

export interface Franja {
  inicio: Date
  fin: Date
}

const fechaValida = (texto: string | null): Date | null => {
  if (!texto) return null
  const fecha = new Date(texto)
  return Number.isNaN(fecha.getTime()) ? null : fecha
}

/** Lee ?inicio&fin. Devuelve null si falta alguna, no es una fecha o fin no es después de inicio. */
export function leerFranja(params: URLSearchParams): Franja | null {
  const inicio = fechaValida(params.get('inicio'))
  const fin = fechaValida(params.get('fin'))
  if (!inicio || !fin || fin <= inicio) return null
  return { inicio, fin }
}

/** Arma "/ruta?inicio=…&fin=…&otros=…". Sin franja, solo los otros parámetros. */
export function conFranja(ruta: string, franja: Franja | null, extra: Record<string, string> = {}): string {
  const params = new URLSearchParams()
  if (franja) {
    params.set('inicio', franja.inicio.toISOString())
    params.set('fin', franja.fin.toISOString())
  }
  for (const [clave, valor] of Object.entries(extra)) params.set(clave, valor)
  const consulta = params.toString()
  return consulta ? `${ruta}?${consulta}` : ruta
}
