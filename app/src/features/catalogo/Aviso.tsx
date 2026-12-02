// Carril B. Aviso chiquito abajo que dura 4 s (DESIGN.md §7 "Éxito": "Agregado al carrito").
// Propuesta para mover a lo compartido (components/): C lo va a necesitar en el carrito.
import { useEffect } from 'react'
import { IconoCheck } from './Iconos'
import estilos from './Aviso.module.css'

export const MS_AVISO = 4000

export function Aviso({ mensaje, onCerrar, ms = MS_AVISO }: { mensaje: string; onCerrar: () => void; ms?: number }) {
  useEffect(() => {
    const id = window.setTimeout(onCerrar, ms)
    return () => window.clearTimeout(id)
  }, [onCerrar, ms])
  return (
    <div className={estilos.aviso} role="status" aria-live="polite">
      <span className={estilos.check}>
        <IconoCheck />
      </span>
      {mensaje}
    </div>
  )
}
