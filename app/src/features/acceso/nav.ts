// Carril A. Ítems del menú de este carril (DESIGN.md §7).
import type { ItemNav } from '../../app/tipos'

export const nav: ItemNav[] = [
  { ruta: '/perfil', claveTexto: 'common:nav.perfil', rol: 'student', orden: 40 },
  { ruta: '/admin/estudiantes', claveTexto: 'common:nav.estudiantes', rol: 'admin', orden: 40 },
]
