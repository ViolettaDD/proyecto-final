// Carril B. Íconos SVG simples (sin dependencias). Decorativos: se esconden del lector de pantalla.
// Sin foto real, la tarjeta muestra el ícono de su categoría (DESIGN.md §11: nunca fotos de internet).
// Propuesta para mover a lo compartido (components/) si otro carril los necesita.
import type { TipoIcono } from './estadoArticulo'

export type { TipoIcono }

const base = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  focusable: false,
}

export function IconoCalendario({ tamano = 24 }: { tamano?: number }) {
  return (
    <svg width={tamano} height={tamano} viewBox="0 0 24 24" {...base}>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </svg>
  )
}

export function IconoFlecha({ abierta = false }: { abierta?: boolean }) {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" {...base}>
      <path d={abierta ? 'M6 15l6-6 6 6' : 'M9 6l6 6-6 6'} />
    </svg>
  )
}

export function IconoBuscar() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" {...base}>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-4-4" />
    </svg>
  )
}

/** Equis del botón de peligro (DESIGN.md §7: basurero o equis). Va dentro de los children de Boton. */
export function IconoEquis() {
  return (
    <svg width={18} height={18} viewBox="0 0 24 24" {...base} strokeWidth={2.4}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  )
}

export function IconoCheck() {
  return (
    <svg width={16} height={16} viewBox="0 0 24 24" {...base} strokeWidth={3}>
      <path d="M5 12l5 5 9-10" />
    </svg>
  )
}

const TRAZOS: Record<TipoIcono, string> = {
  camara: 'M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 100-8 4 4 0 000 8z',
  luz: 'M9 18h6M10 21h4M12 3a6 6 0 00-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0012 3z',
  microfono: 'M12 3a3 3 0 013 3v6a3 3 0 01-6 0V6a3 3 0 013-3zM6 11a6 6 0 0012 0M12 17v4M8 21h8',
  tripode: 'M9 3h6v4H9zM12 7v5M12 12l-6 9M12 12l6 9M12 12v9',
  caja: 'M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10',
  kit: 'M4 7h16v13H4zM9 7V4h6v3M4 12h16',
  espacio: 'M4 21V5l8-2 8 2v16M4 21h16M10 21v-5h4v5M8 8h2M14 8h2M8 12h2M14 12h2',
}

export function IconoArticulo({ tipo, tamano = 48 }: { tipo: TipoIcono; tamano?: number }) {
  return (
    <svg width={tamano} height={tamano} viewBox="0 0 24 24" {...base} strokeWidth={1.4}>
      <path d={TRAZOS[tipo]} />
    </svg>
  )
}
