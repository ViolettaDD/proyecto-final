// Carril B. Ítems del menú de este carril (DESIGN.md §7).
import type { ItemNav } from '../../app/tipos'

export const nav: ItemNav[] = [
  { ruta: '/', claveTexto: 'common:nav.inicio', rol: 'estudiante', orden: 10 },
  { ruta: '/explorar', claveTexto: 'common:nav.explorar', rol: 'estudiante', orden: 20 },
  { ruta: '/admin/hoy', claveTexto: 'common:nav.hoy', rol: 'administrador', orden: 10 },
  { ruta: '/admin/solicitudes', claveTexto: 'common:nav.solicitudes', rol: 'administrador', orden: 20 },
  { ruta: '/admin/inventario', claveTexto: 'common:nav.inventario', rol: 'administrador', orden: 30 },
]
