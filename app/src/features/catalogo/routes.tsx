// Carril B. Rutas de este carril: se registran solas en el router (app/router.tsx).
import type { RutaFeature } from '../../app/tipos'
import { PaginaMarcador } from './PaginaMarcador'

export const rutas: RutaFeature[] = [
  // Inicio del estudiante: primero la fecha (D-30, DESIGN.md §3).
  { path: '/', element: <PaginaMarcador clave="inicio" />, acceso: ['estudiante'] },
  { path: '/explorar', element: <PaginaMarcador clave="explorar" />, acceso: ['estudiante'] },
  { path: '/admin/inventario', element: <PaginaMarcador clave="inventario" />, acceso: ['administrador'] },
  // Segunda tarea de B: consumen las funciones del carril C (docs/arquitectura.md).
  { path: '/admin/hoy', element: <PaginaMarcador clave="hoy" />, acceso: ['administrador'] },
  { path: '/admin/solicitudes', element: <PaginaMarcador clave="solicitudes" />, acceso: ['administrador'] },
]
