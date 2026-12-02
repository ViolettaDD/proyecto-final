// Carril C. Íconos lineales de reservas. Decorativos: el botón o el texto que los acompaña da el nombre.
const TRAZOS = {
  carrito: 'M3 4h2l2.4 11h10.2L20 7H6M9 20h.01M17 20h.01',
  campana: 'M6 16V11a6 6 0 0112 0v5l2 2H4zM10 21h4',
  basurero: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5',
  info: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 11v5M12 8h.01',
  reloj: 'M7 3h10M7 21h10M8 3v4l4 5 4-5V3M8 21v-4l4-5 4 5v4',
  codigo: 'M6 3h9l4 4v14H6zM9 12h6M9 16h6',
  descargar: 'M12 4v11M7 11l5 5 5-5M5 20h14',
} as const
export type NombreIcono = keyof typeof TRAZOS

export function Icono({ nombre, tamano = 24 }: { nombre: NombreIcono; tamano?: number }) {
  return (
    <svg
      width={tamano} height={tamano} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"
    >
      <path d={TRAZOS[nombre]} />
    </svg>
  )
}
