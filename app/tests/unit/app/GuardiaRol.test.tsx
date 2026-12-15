import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import type { Sesion } from '../../../src/app/AuthProvider'

let sesion: Partial<Sesion> = {}
vi.mock('../../../src/app/AuthProvider', () => ({ useSession: () => sesion }))

const { GuardiaRol } = await import('../../../src/app/GuardiaRol')

function montar(inicio: string) {
  render(
    <MemoryRouter initialEntries={[inicio]}>
      <Routes>
        <Route
          path="/reservas"
          element={
            <GuardiaRol acceso={['student']}>
              <p>reservas</p>
            </GuardiaRol>
          }
        />
        <Route path="/acceso/clave" element={<p>crear clave</p>} />
        <Route path="/acceso" element={<p>login</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('GuardiaRol y la contraseña (spec 01 §4, CA-16)', () => {
  beforeEach(() => {
    sesion = { cargando: false, usuario: { id: 'u1' } as Sesion['usuario'], rol: 'student', necesitaClave: false }
  })

  it('con sesión y contraseña creada, deja pasar', () => {
    montar('/reservas')
    expect(screen.getByText('reservas')).toBeInTheDocument()
  })

  it('con sesión y sin contraseña, lleva a /acceso/clave', () => {
    sesion = { ...sesion, necesitaClave: true }
    montar('/reservas')
    expect(screen.getByText('crear clave')).toBeInTheDocument()
  })

  it('sin sesión sigue llevando a /acceso', () => {
    sesion = { cargando: false, usuario: null, rol: null, necesitaClave: false }
    montar('/reservas')
    expect(screen.getByText('login')).toBeInTheDocument()
  })
})
