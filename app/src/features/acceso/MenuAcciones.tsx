// Carril A (spec 01 CA-15). Menú "⋮" de una fila: flechas para moverse, Escape o tocar fuera lo cierra
// y el foco vuelve al botón.
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { Icono, type NombreIcono } from '../../components/Icono'
import estilos from './MenuAcciones.module.css'

export interface OpcionMenu {
  texto: string
  icono: NombreIcono
  peligro?: boolean
  alElegir: () => void
}

export function MenuAcciones({ etiqueta, opciones }: { etiqueta: string; opciones: OpcionMenu[] }) {
  const [abierto, setAbierto] = useState(false)
  const idMenu = useId()
  const boton = useRef<HTMLButtonElement>(null)
  const caja = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!abierto) return
    caja.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus()
    const fuera = (ev: MouseEvent) => {
      if (!caja.current?.contains(ev.target as Node)) setAbierto(false)
    }
    document.addEventListener('mousedown', fuera)
    return () => document.removeEventListener('mousedown', fuera)
  }, [abierto])

  function cerrar() {
    setAbierto(false)
    boton.current?.focus()
  }

  function alTeclear(ev: KeyboardEvent) {
    const items = [...(caja.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])]
    const i = items.indexOf(document.activeElement as HTMLElement)
    if (ev.key === 'Escape') {
      ev.preventDefault()
      cerrar()
    } else if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
      ev.preventDefault()
      const paso = ev.key === 'ArrowDown' ? 1 : -1
      items[(i + paso + items.length) % items.length]?.focus()
    } else if (ev.key === 'Tab') {
      setAbierto(false)
    }
  }

  return (
    <div className={estilos.caja} ref={caja} onKeyDown={alTeclear}>
      <button
        ref={boton}
        type="button"
        className={estilos.boton}
        aria-label={etiqueta}
        aria-haspopup="menu"
        aria-expanded={abierto}
        aria-controls={abierto ? idMenu : undefined}
        onClick={() => setAbierto((a) => !a)}
      >
        <Icono nombre="more_vert" />
      </button>
      {abierto && (
        <ul id={idMenu} role="menu" aria-label={etiqueta} className={estilos.menu}>
          {opciones.map((o) => (
            <li key={o.texto} role="none">
              <button
                type="button"
                role="menuitem"
                className={`${estilos.opcion} ${o.peligro ? estilos.peligro : ''}`}
                onClick={() => {
                  // Primero el foco al botón: si la opción abre un diálogo, al cerrarse vuelve aquí.
                  cerrar()
                  o.alElegir()
                }}
              >
                <Icono nombre={o.icono} tamano={20} />
                {o.texto}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
