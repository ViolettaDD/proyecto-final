// Carril A. Ítems del menú de este carril (DESIGN.md §7).
import type { ItemNav } from '../../app/tipos'

export const nav: ItemNav[] = [
  { ruta: '/perfil', claveTexto: 'common:nav.perfil', rol: 'estudiante', orden: 40 },
  { ruta: '/admin/estudiantes', claveTexto: 'common:nav.estudiantes', rol: 'administrador', orden: 40 },
]
