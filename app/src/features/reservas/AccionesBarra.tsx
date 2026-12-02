// Carril C. Campana y carrito con contador en la barra de arriba (DESIGN.md §7). Solo para el estudiante.
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { useCarrito } from './carrito'
import { useFeriados } from './feriados'
import { Icono } from './Iconos'
import { contarArticulos } from './tipos'
import estilos from './AccionesBarra.module.css'

export function AccionesBarra() {
  const { t } = useTranslation('reservas')
  useFeriados() // los deja listos antes de abrir el calendario
  const total = contarArticulos(useCarrito().carrito.items)
  return (
    <>
      <Link className={estilos.icono} to="/avisos" aria-label={t('avisos.titulo')}>
        <Icono nombre="campana" />
      </Link>
      <Link className={estilos.icono} to="/carrito" aria-label={t('carrito.etiquetaIcono', { count: total })}>
        <Icono nombre="carrito" />
        {total > 0 && <span className={`numeros ${estilos.contador}`} aria-hidden="true">{total > 99 ? '99+' : total}</span>}
      </Link>
    </>
  )
}
