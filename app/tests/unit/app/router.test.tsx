import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { RouterProvider, createMemoryRouter } from 'react-router'
import { AuthProvider } from '../../../src/app/AuthProvider'
import { itemsDeMenu, menuPara } from '../../../src/app/navegacion'
import { construirRutas, recolectarRutas } from '../../../src/app/router'
import type { RutaFeature } from '../../../src/app/tipos'

describe('router por carriles', () => {
  it('detecta rutas duplicadas entre carriles', () => {
    const r: RutaFeature = { path: '/x', element: null, acceso: 'publica' }
    expect(() => recolectarRutas({ a: [r], b: [r] })).toThrow(/duplicada/)
  })

  it('sin sesión, una ruta protegida manda a /acceso', async () => {
    const router = createMemoryRouter(construirRutas(), { initialEntries: ['/reservas'] })
    render(
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>,
    )
    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/acceso')
    expect(screen.queryByText(/crear cuenta/i)).not.toBeInTheDocument() // RN-02
  })
})

describe('menú (DESIGN.md §7)', () => {
  it('estudiante: Inicio, Explorar, Reservas, Perfil', () => {
    expect(menuPara('student').map((i) => i.ruta)).toEqual(['/', '/explorar', '/reservas', '/perfil'])
  })
  it('administrador: Hoy, Solicitudes, Inventario, Estudiantes', () => {
    expect(menuPara('admin').map((i) => i.ruta)).toEqual([
      '/admin/hoy',
      '/admin/solicitudes',
      '/admin/inventario',
      '/admin/estudiantes',
    ])
  })
  it('sin rol no hay menú', () => {
    expect(itemsDeMenu([[{ ruta: '/', claveTexto: 'x', rol: 'student', orden: 1 }]], null)).toEqual([])
  })
})

// resolverPerfil se prueba en sesion.test.ts (spec 01 §6; reemplaza al stub PR-04).
