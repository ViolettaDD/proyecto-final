// Carril B. Íconos del catálogo sobre el <Icono> compartido (Material Symbols Outlined). Decorativos: se esconden
// del lector de pantalla. Sin foto real, la tarjeta muestra el ícono de su categoría (DESIGN.md §11).
// Mismas exportaciones y props que antes: los archivos que los importan no cambian.
import { Icono, type NombreIcono } from '../../components/Icono'
import type { TipoIcono } from './estadoArticulo'

export type { TipoIcono }

export function IconoCalendario({ tamano = 24 }: { tamano?: number }) {
  return <Icono nombre="calendar_month" tamano={tamano} />
}

export function IconoFlecha({ abierta = false }: { abierta?: boolean }) {
  return <Icono nombre={abierta ? 'expand_less' : 'chevron_right'} tamano={20} />
}

export function IconoBuscar() {
  return <Icono nombre="search" tamano={20} />
}

/** Equis del botón de peligro (DESIGN.md §7: basurero o equis). Va dentro de los children de Boton. */
export function IconoEquis() {
  return <Icono nombre="close" tamano={18} />
}

export function IconoCheck() {
  return <Icono nombre="check" tamano={16} />
}

// Material no tiene trípode: se usa la cámara de video (decisión del equipo).
const CATEGORIAS: Record<TipoIcono, NombreIcono> = {
  camara: 'photo_camera',
  luz: 'lightbulb',
  microfono: 'mic',
  tripode: 'videocam',
  caja: 'inventory_2',
  kit: 'home_repair_service',
  espacio: 'meeting_room',
}

export function IconoArticulo({ tipo, tamano = 48 }: { tipo: TipoIcono; tamano?: number }) {
  return <Icono nombre={CATEGORIAS[tipo]} tamano={tamano} />
}
