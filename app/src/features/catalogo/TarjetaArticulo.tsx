// Carril B. Tarjeta del catálogo (DESIGN.md §7 "Tarjeta de equipo"): foto real sobre blanco o el
// ícono de la categoría, etiqueta sólida de estado, nombre en negrita (máx. 2 líneas) y un detalle
// ("Incluye 5 piezas", "Capacidad por confirmar").
import { Link } from 'react-router'
import type { EstadoVisible, TipoIcono } from './estadoArticulo'
import { EtiquetaUnidad } from './EtiquetaUnidad'
import { IconoArticulo } from './Iconos'
import estilos from './TarjetaArticulo.module.css'

export interface TarjetaArticuloProps {
  href: string
  nombre: string
  foto: string | null
  icono: TipoIcono
  estado: EstadoVisible
  detalle?: string
}

export function TarjetaArticulo({ href, nombre, foto, icono, estado, detalle }: TarjetaArticuloProps) {
  return (
    <Link to={href} className={estilos.tarjeta}>
      <span className={estilos.foto}>
        <IconoArticulo tipo={icono} tamano={56} />
        {foto && <img src={foto} alt={nombre} loading="lazy" onError={(e) => { e.currentTarget.hidden = true }} />}
        <span className={estilos.disponibilidad}><EtiquetaUnidad estado={estado} /></span>
      </span>
      <span className={estilos.cuerpo}>
        <span className={estilos.nombre}>{nombre}</span>
        {detalle && <span className={estilos.detalle}>{detalle}</span>}
      </span>
    </Link>
  )
}
