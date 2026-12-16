// Carril B. Rutas de este carril: se registran solas en el router (app/router.tsx).
import type { RutaFeature } from '../../app/tipos'
import { PaginaDetalleEquipo } from './PaginaDetalleEquipo'
import { PaginaDetalleKit } from './PaginaDetalleKit'
import { PaginaEditarSolicitud } from './PaginaEditarSolicitud'
import { PaginaExplorar } from './PaginaExplorar'
import { PaginaHoy } from './PaginaHoy'
import { PaginaInicio } from './PaginaInicio'
import { PaginaInventario } from './PaginaInventario'
import { PaginaSolicitudes } from './PaginaSolicitudes'

export const rutas: RutaFeature[] = [
  // Inicio del estudiante: primero la fecha (D-30, DESIGN.md §3).
  { path: '/', element: <PaginaInicio />, acceso: ['student'] },
  { path: '/explorar', element: <PaginaExplorar />, acceso: ['student'] },
  // Detalle (spec 02 §6). La fecha viaja en ?inicio&fin.
  { path: '/explorar/equipo/:id', element: <PaginaDetalleEquipo />, acceso: ['student'] },
  { path: '/explorar/kit/:id', element: <PaginaDetalleKit />, acceso: ['student'] },
  { path: '/admin/inventario', element: <PaginaInventario />, acceso: ['admin'] },
  // Segunda tarea de B: consumen las funciones del carril C (docs/arquitectura.md).
  { path: '/admin/hoy', element: <PaginaHoy />, acceso: ['admin'] },
  // Spec 02b CA-9: una sola ruta para la lista y el detalle (en la compu van lado a lado).
  { path: '/admin/solicitudes/:id?', element: <PaginaSolicitudes />, acceso: ['admin'] },
  // Spec 02c: el admin edita los artículos de una solicitud En espera o Aprobada.
  { path: '/admin/solicitudes/:id/editar', element: <PaginaEditarSolicitud />, acceso: ['admin'] },
]
