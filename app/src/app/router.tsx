// Router: registra solo las rutas de features/*/routes.tsx (import.meta.glob).
// Para sumar una pantalla, edita el routes.tsx de TU carril; este archivo no se toca.
import { Navigate, createBrowserRouter, type RouteObject } from 'react-router'
import { GuardiaRol } from './GuardiaRol'
import { Layout } from './Layout'
import type { RutaFeature } from './tipos'

const modulos = import.meta.glob<RutaFeature[]>('../features/*/routes.tsx', { eager: true, import: 'rutas' })

/** Junta las rutas de todos los carriles y avisa si dos carriles reclaman el mismo path. */
export function recolectarRutas(porArchivo: Record<string, readonly RutaFeature[]>): RutaFeature[] {
  const vistas = new Map<string, string>()
  const todas: RutaFeature[] = []
  for (const [archivo, rutas] of Object.entries(porArchivo)) {
    for (const ruta of rutas) {
      const previo = vistas.get(ruta.path)
      if (previo) throw new Error(`Ruta duplicada "${ruta.path}" en ${archivo} y ${previo}`)
      vistas.set(ruta.path, archivo)
      todas.push(ruta)
    }
  }
  return todas
}

export function construirRutas(porArchivo: Record<string, readonly RutaFeature[]> = modulos): RouteObject[] {
  const hijas: RouteObject[] = recolectarRutas(porArchivo).map((ruta) => ({
    path: ruta.path,
    element: <GuardiaRol acceso={ruta.acceso}>{ruta.element}</GuardiaRol>,
  }))
  return [{ element: <Layout />, children: [...hijas, { path: '*', element: <Navigate to="/" replace /> }] }]
}

export function crearRouter() {
  return createBrowserRouter(construirRutas())
}
