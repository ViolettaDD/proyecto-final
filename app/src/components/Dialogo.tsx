// Compartido (spec 01 CA-15, spec 02 inventario). Diálogo modal: al centro (confirmaciones) o como panel a la derecha
// (Dar de alta). Escape y el fondo lo cierran; el foco entra al abrir, no sale con Tab y vuelve al cerrar.
import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Icono } from './Icono'
import estilos from './Dialogo.module.css'

const ENFOCABLES = 'button:not([disabled]), input:not([disabled]), select, textarea, a[href], [tabindex]:not([tabindex="-1"])'

interface Props {
  titulo: string
  onCerrar: () => void
  lateral?: boolean
  children: ReactNode
}

export function Dialogo({ titulo, onCerrar, lateral = false, children }: Props) {
  const { t } = useTranslation('common')
  const idTitulo = useId()
  const caja = useRef<HTMLDivElement>(null)
  const cerrarRef = useRef(onCerrar)
  useEffect(() => {
    cerrarRef.current = onCerrar
  })

  useEffect(() => {
    const anterior = document.activeElement as HTMLElement | null
    const nodo = caja.current
    // El primer campo (o botón) que no sea la equis de cerrar.
    const enfocables = nodo ? [...nodo.querySelectorAll<HTMLElement>(ENFOCABLES)] : []
    // data-autofocus elige otro (p. ej. Cancelar en una confirmación de peligro).
    ;(nodo?.querySelector<HTMLElement>('[data-autofocus]') ?? enfocables[1] ?? enfocables[0] ?? nodo)?.focus()
    return () => anterior?.focus()
  }, [])

  function alTeclear(ev: KeyboardEvent) {
    if (ev.key === 'Escape') {
      ev.stopPropagation()
      cerrarRef.current()
      return
    }
    if (ev.key !== 'Tab' || !caja.current) return
    const lista = [...caja.current.querySelectorAll<HTMLElement>(ENFOCABLES)]
    const primero = lista[0]
    const ultimo = lista[lista.length - 1]
    if (!primero || !ultimo) return
    if (ev.shiftKey && document.activeElement === primero) {
      ev.preventDefault()
      ultimo.focus()
    } else if (!ev.shiftKey && document.activeElement === ultimo) {
      ev.preventDefault()
      primero.focus()
    }
  }

  return (
    <div className={estilos.fondo} onMouseDown={(ev) => ev.target === ev.currentTarget && onCerrar()}>
      <div
        ref={caja}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        tabIndex={-1}
        className={lateral ? estilos.lateral : estilos.centro}
        onKeyDown={alTeclear}
      >
        <div className={estilos.cabecera}>
          <h2 id={idTitulo}>{titulo}</h2>
          <button type="button" className={estilos.cerrar} aria-label={t('pantalla.cerrar')} onClick={onCerrar}>
            <Icono nombre="close" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
