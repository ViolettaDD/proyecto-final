// Carril B. Fotos reales de un equipo: máximo 2, la principal primero (RN-26). La vista ya las limita;
// esto lo asegura también en pantalla. Nunca fotos de internet (DESIGN.md §11).
import type { Json } from '../../types/database'

export function fotosDe(images: Json | null | undefined, imagenPrincipal: string | null | undefined): string[] {
  const lista = Array.isArray(images) ? images.filter((u): u is string => typeof u === 'string' && u.length > 0) : []
  if (lista.length === 0 && imagenPrincipal) lista.push(imagenPrincipal)
  return lista.slice(0, 2)
}
