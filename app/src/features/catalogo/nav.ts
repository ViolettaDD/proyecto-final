// Carril B. Ítems del menú de este carril (DESIGN.md §7).
import type { ItemNav } from '../../app/tipos'

export const nav: ItemNav[] = [
  { ruta: '/', claveTexto: 'common:nav.inicio', rol: 'student', orden: 10 },
  { ruta: '/explorar', claveTexto: 'common:nav.explorar', rol: 'student', orden: 20 },
  { ruta: '/admin/hoy', claveTexto: 'common:nav.hoy', rol: 'admin', orden: 10 },
  { ruta: '/admin/solicitudes', claveTexto: 'common:nav.solicitudes', rol: 'admin', orden: 20 },
  { ruta: '/admin/inventario', claveTexto: 'common:nav.inventario', rol: 'admin', orden: 30 },
]
