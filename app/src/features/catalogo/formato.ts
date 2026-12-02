// Carril B. Texto de una franja según DESIGN.md §8, armado SOLO con lib/fechas.ts.
// "Hoy, 10:00–12:00" · "mié 2 dic, 10:00–12:00" · "mié 2 dic, 10:00 – jue 3 dic, 12:00"
import type { TFunction } from 'i18next'
import { diaRelativo, formatearFechaCorta, formatearHora, partesEnGuayaquil, type Idioma } from '../../lib/fechas'
import type { KitCatalogo } from './api'
import type { Franja } from './fechaUrl'

export function idiomaDe(lng: string | undefined): Idioma {
  return lng?.startsWith('en') ? 'en' : 'es'
}

function dia(fecha: Date, idioma: Idioma, t: TFunction, ahora: Date): string {
  const relativo = diaRelativo(fecha, ahora)
  return relativo ? t(`common:fechas.${relativo}`) : formatearFechaCorta(fecha, idioma)
}

export function formatearFranja(franja: Franja, idioma: Idioma, t: TFunction, ahora: Date = new Date()): string {
  const a = partesEnGuayaquil(franja.inicio)
  const b = partesEnGuayaquil(franja.fin)
  const mismoDia = a.anio === b.anio && a.mes === b.mes && a.dia === b.dia
  const diaInicio = dia(franja.inicio, idioma, t, ahora)
  if (mismoDia) return `${diaInicio}, ${formatearHora(franja.inicio)}–${formatearHora(franja.fin)}`
  return `${diaInicio}, ${formatearHora(franja.inicio)} – ${dia(franja.fin, idioma, t, ahora)}, ${formatearHora(franja.fin)}`
}

/** "Incluye 5 piezas" o la capacidad de un espacio (DESIGN.md §7). */
export function detalleKit(kit: Pick<KitCatalogo, 'kind' | 'capacity' | 'parts_count'>, t: TFunction): string {
  if (kit.kind === 'space') {
    // [PROVISIONAL] capacidad por confirmar con el cliente
    return kit.capacity ? t('catalogo:explorar.capacidad', { count: kit.capacity }) : t('catalogo:explorar.capacidadPorConfirmar')
  }
  return t('catalogo:explorar.piezas', { count: kit.parts_count ?? 0 })
}
