// Carril C. Miniatura: foto real del inventario o ícono (DESIGN.md §11: nunca fotos de internet).
import { IconoArticulo, type TipoIcono } from '../catalogo/Iconos'
import estilos from './Reservas.module.css'

export function FotoArticulo({ foto, alt, icono = 'caja' }: { foto: string | null; alt: string; icono?: TipoIcono }) {
  return (
    <span className={estilos.miniatura}>
      {foto ? <img src={foto} alt={alt} loading="lazy" /> : <IconoArticulo tipo={icono} tamano={32} />}
    </span>
  )
}
