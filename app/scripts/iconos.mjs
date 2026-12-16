#!/usr/bin/env node
// Genera src/components/iconos-trazos.ts con los trazos de Material Symbols Outlined (decisión del equipo en Figma).
//
//   npm run iconos      (desde app/)
//
// Baja cada SVG de fonts.gstatic.com (24 px, peso 400, grado 0) y guarda solo el atributo `d`.
// El archivo generado se sube al repo: compilar y probar no usan red. viewBox de Material: 0 -960 960 960.
// Para sumar un ícono: agrégalo a NOMBRES (y a RELLENOS si el menú lo muestra activo) y vuelve a correrlo.
import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

/** Íconos que usa la app (DESIGN.md §7). Orden alfabético. */
const NOMBRES = [
  'add',
  'block',
  'calendar_month',
  'check',
  'chevron_right',
  'close',
  'delete',
  'description',
  'domain',
  'download',
  'edit',
  'expand_less',
  'group',
  'home',
  'home_repair_service',
  'hourglass_empty',
  'info',
  'input',
  'inventory_2',
  'lightbulb',
  'list',
  'lock',
  'lock_open',
  'mail',
  'meeting_room',
  'more_vert',
  'mic',
  'notifications',
  'output',
  'person',
  'person_add',
  'photo_camera',
  'search',
  'shopping_cart',
  'stacks',
  'today',
  'videocam',
  'warning',
]

/** Los que tienen versión rellena (ítem activo del menú). */
const RELLENOS = ['calendar_month', 'description', 'group', 'home', 'inventory_2', 'person', 'today']

const BASE = 'https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined'

async function trazo(nombre, estilo) {
  const url = `${BASE}/${nombre}/${estilo}/24px.svg`
  const respuesta = await fetch(url)
  if (!respuesta.ok) throw new Error(`${nombre} (${estilo}): HTTP ${respuesta.status}`)
  const svg = await respuesta.text()
  if (!svg.includes('viewBox="0 -960 960 960"')) throw new Error(`${nombre} (${estilo}): viewBox inesperado`)
  const trazos = [...svg.matchAll(/\sd="([^"]+)"/g)].map((m) => m[1])
  if (trazos.length === 0) throw new Error(`${nombre} (${estilo}): sin trazo`)
  return trazos.join(' ')
}

const lineas = async (nombres, estilo) =>
  (await Promise.all(nombres.map(async (n) => `  ${n}: '${await trazo(n, estilo)}',`))).join('\n')

const salida = `// GENERADO por scripts/iconos.mjs (npm run iconos). No se edita a mano.
// Trazos de Material Symbols Outlined (Apache 2.0), 24 px, viewBox 0 -960 960 960.
export const TRAZOS = {
${await lineas(NOMBRES, 'default')}
} as const

export type NombreIcono = keyof typeof TRAZOS

/** Versión rellena, para el ítem activo del menú (DESIGN.md §7). */
export const RELLENOS: Partial<Record<NombreIcono, string>> = {
${await lineas(RELLENOS, 'fill1')}
}
`

const destino = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'components', 'iconos-trazos.ts')
writeFileSync(destino, salida)
console.log(`✔ ${NOMBRES.length} íconos y ${RELLENOS.length} rellenos en src/components/iconos-trazos.ts`)
