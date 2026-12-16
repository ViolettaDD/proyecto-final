// Carril C. Íconos de reservas sobre el <Icono> compartido (Material Symbols Outlined).
// Decorativos: el botón o el texto que los acompaña da el nombre. Mismas exportaciones y props que antes.
import { Icono as IconoMaterial, type NombreIcono as NombreMaterial } from '../../components/Icono'

const EQUIVALENCIAS = {
  carrito: 'shopping_cart',
  campana: 'notifications',
  basurero: 'delete',
  info: 'info',
  reloj: 'hourglass_empty',
  codigo: 'description',
  descargar: 'download',
} as const satisfies Record<string, NombreMaterial>
export type NombreIcono = keyof typeof EQUIVALENCIAS

export function Icono({ nombre, tamano = 24 }: { nombre: NombreIcono; tamano?: number }) {
  return <IconoMaterial nombre={EQUIVALENCIAS[nombre]} tamano={tamano} />
}
