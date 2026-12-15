import { afterEach, describe, expect, it, vi } from 'vitest'
import { render as renderBase, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import type { ReactElement } from 'react'
import userEvent from '@testing-library/user-event'
import i18n from '../../../src/i18n'
import { VistaPerfil } from '../../../src/features/acceso/PaginaPerfil'
import type { PerfilSesion } from '../../../src/app/AuthProvider'

const activo: PerfilSesion = {
  nombre: 'Ana Pérez',
  correo: 'ana@usfq.edu.ec',
  codigoBanner: '00212345',
  semestre: 5,
  telefono: '099 123 4567',
  carrera: 'Cine',
  bloqueadoHasta: null,
  motivoBloqueo: null,
}
// 15 dic 2026 17:00 en Guayaquil.
const bloqueado: PerfilSesion = { ...activo, bloqueadoHasta: '2026-12-15T22:00:00Z', motivoBloqueo: 'damage' }

// VistaPerfil tiene un enlace (Cambiar contraseña): necesita un router.
const render = (ui: ReactElement) => renderBase(ui, { wrapper: MemoryRouter })

afterEach(async () => {
  await i18n.changeLanguage('es')
})

describe('Perfil (spec 01 §10, H-3)', () => {
  it('muestra nombre, correo, código Banner y "Activa"', () => {
    render(<VistaPerfil perfil={activo} estadoCuenta="active" onCerrarSesion={vi.fn()} onReintentar={vi.fn()} />)
    expect(screen.getByRole('heading', { name: 'Perfil' })).toBeInTheDocument()
    expect(screen.getByText('Ana Pérez')).toBeInTheDocument()
    expect(screen.getByText('ana@usfq.edu.ec')).toBeInTheDocument()
    expect(screen.getByText('00212345')).toBeInTheDocument()
    // RN-40: semestre, teléfono y carrera si los hay.
    expect(screen.getByText('Semestre')).toBeInTheDocument()
    expect(screen.getByText('5')).toBeInTheDocument()
    expect(screen.getByText('099 123 4567')).toBeInTheDocument()
    expect(screen.getByText('Cine')).toBeInTheDocument()
    expect(screen.getByText('Activa')).toBeInTheDocument()
    expect(screen.queryByRole('note')).not.toBeInTheDocument()
  })

  it('CA-6: bloqueada siempre con fecha y motivo (DESIGN.md §8)', () => {
    render(<VistaPerfil perfil={bloqueado} estadoCuenta="blocked" onCerrarSesion={vi.fn()} onReintentar={vi.fn()} />)
    expect(screen.getByText('Bloqueada hasta el mar 15 dic')).toBeInTheDocument()
    expect(screen.getByRole('note')).toHaveTextContent(
      'Tu cuenta está bloqueada hasta el mar 15 dic por un daño en un equipo.',
    )
  })

  it('bloqueada sin motivo conocido → no inventa un motivo (revisor)', () => {
    render(
      <VistaPerfil
        perfil={{ ...bloqueado, motivoBloqueo: null }}
        estadoCuenta="blocked"
        onCerrarSesion={vi.fn()}
        onReintentar={vi.fn()}
      />,
    )
    expect(screen.getByRole('note')).toHaveTextContent('Tu cuenta está bloqueada hasta el mar 15 dic.')
    expect(screen.getByRole('note')).not.toHaveTextContent(/daño|devolución/)
  })

  it('sin semestre, teléfono ni carrera no muestra esas filas', () => {
    render(
      <VistaPerfil
        perfil={{ ...activo, semestre: null, telefono: null, carrera: null }}
        estadoCuenta="active"
        onCerrarSesion={vi.fn()}
        onReintentar={vi.fn()}
      />,
    )
    expect(screen.queryByText('Semestre')).not.toBeInTheDocument()
    expect(screen.queryByText('Teléfono')).not.toBeInTheDocument()
    expect(screen.queryByText('Carrera')).not.toBeInTheDocument()
  })

  it('sin código Banner lo dice', () => {
    render(
      <VistaPerfil perfil={{ ...activo, codigoBanner: null }} estadoCuenta="active" onCerrarSesion={vi.fn()} onReintentar={vi.fn()} />,
    )
    expect(screen.getByText('Sin código')).toBeInTheDocument()
  })

  it('enlace "Cambiar contraseña" a /acceso/clave (spec 01 §4, paso 5)', () => {
    render(<VistaPerfil perfil={activo} estadoCuenta="active" onCerrarSesion={vi.fn()} onReintentar={vi.fn()} />)
    expect(screen.getByRole('link', { name: 'Cambiar contraseña' })).toHaveAttribute('href', '/acceso/clave')
  })

  it('cerrar sesión llama a la función de la sesión', async () => {
    const onCerrarSesion = vi.fn()
    render(<VistaPerfil perfil={activo} estadoCuenta="active" onCerrarSesion={onCerrarSesion} onReintentar={vi.fn()} />)
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }))
    expect(onCerrarSesion).toHaveBeenCalledOnce()
  })

  it('CA-11: sin perfil (no se pudo leer) → error con Reintentar', async () => {
    const onReintentar = vi.fn()
    render(<VistaPerfil perfil={null} estadoCuenta={null} onCerrarSesion={vi.fn()} onReintentar={onReintentar} />)
    expect(screen.getByRole('alert')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(onReintentar).toHaveBeenCalledOnce()
  })

  it('CA-13: en inglés', async () => {
    await i18n.changeLanguage('en')
    render(<VistaPerfil perfil={bloqueado} estadoCuenta="blocked" onCerrarSesion={vi.fn()} onReintentar={vi.fn()} />)
    expect(screen.getByRole('heading', { name: 'Profile' })).toBeInTheDocument()
    expect(screen.getByText('Blocked until Tue, Dec 15')).toBeInTheDocument()
    expect(screen.getByRole('note')).toHaveTextContent('Your account is blocked until Tue, Dec 15 because of damage to equipment.')
    expect(screen.getByRole('button', { name: 'Log out' })).toBeInTheDocument() // common:sesion.cerrar
  })
})
