import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import type { Sesion } from '../../../src/app/AuthProvider'

let sesion: Partial<Sesion> = {}
vi.mock('../../../src/app/AuthProvider', () => ({ useSession: () => sesion }))

const { Layout } = await import('../../../src/app/Layout')

function montar() {
  render(
    <MemoryRouter initialEntries={['/acceso/clave']}>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/acceso/clave" element={<p>crear clave</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )
}

describe('Layout y la contraseña pendiente (spec 01 §4)', () => {
  it('admin con contraseña: muestra el menú', () => {
    sesion = { rol: 'admin', necesitaClave: false }
    montar()
    expect(screen.getByRole('navigation')).toBeInTheDocument()
  })

  it('mientras falta crear la contraseña no hay menú (todavía no entró del todo)', () => {
    sesion = { rol: 'admin', necesitaClave: true }
    montar()
    expect(screen.getByText('crear clave')).toBeInTheDocument()
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  })
})
