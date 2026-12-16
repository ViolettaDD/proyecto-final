// Ícono compartido: trazos de Material Symbols Outlined (DESIGN.md §7), sin dependencias ni fuente web.
// Decorativo: el texto o el aria-label del control que lo acompaña da el nombre (DESIGN.md §10).
// Toma el color del texto (currentColor). Para sumar un ícono: scripts/iconos.mjs y `npm run iconos`.
import { RELLENOS, TRAZOS, type NombreIcono } from './iconos-trazos'

export type { NombreIcono }

interface Props {
  nombre: NombreIcono
  /** Lado en px. Por defecto 24. */
  tamano?: number
  /** Versión rellena (ítem activo); si no hay, la normal. */
  relleno?: boolean
  className?: string
}

export function Icono({ nombre, tamano = 24, relleno = false, className }: Props) {
  const d = (relleno && RELLENOS[nombre]) || TRAZOS[nombre]
  return (
    <svg
      className={className}
      width={tamano}
      height={tamano}
      viewBox="0 -960 960 960"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <path d={d} />
    </svg>
  )
}
