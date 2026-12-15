import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import type { User } from '@supabase/supabase-js'
import i18n from '../../../src/i18n'
import type { Sesion } from '../../../src/app/AuthProvider'
import { PaginaClave, type ClienteAuthClave } from '../../../src/features/acceso/PaginaClave'

let sesion: Partial<Sesion> = {}
vi.mock('../../../src/app/AuthProvider', () => ({ useSession: () => sesion }))
const cerrarSesion = vi.fn(async () => {})
const conSesion = (necesitaClave: boolean): Partial<Sesion> => ({
  cerrarSesion,
  cargando: false,
  usuario: { id: 'u1' } as User,
  rol: 'student',
  necesitaClave,
})

function authFalso(respuesta: { error: unknown } = { error: null }) {
  return { updateUser: vi.fn<ClienteAuthClave['updateUser']>().mockResolvedValue(respuesta) }
}

function arbol(auth: ClienteAuthClave, desde?: string, hash = '') {
  return (
    <MemoryRouter initialEntries={[{ pathname: '/acceso/clave', hash, state: desde ? { desde } : null }]}>
      <Routes>
        <Route path="/acceso/clave" element={<PaginaClave auth={auth} />} />
        <Route path="/acceso" element={<PantallaLogin />} />
        <Route path="/" element={<p>pantalla inicio</p>} />
        <Route path="/reservas" element={<p>pantalla reservas</p>} />
      </Routes>
    </MemoryRouter>
  )
}

function PantallaLogin() {
  const { search } = useLocation()
  return <p>pantalla login{search}</p>
}

async function escribir(clave: string, repetida: string) {
  await userEvent.type(screen.getByLabelText('Contraseña nueva'), clave)
  await userEvent.type(screen.getByLabelText('Repite la contraseña'), repetida)
  await userEvent.click(screen.getByRole('button', { name: 'Guardar contraseña' }))
}

afterEach(async () => {
  await i18n.changeLanguage('es')
})

describe('Crear contraseña (spec 01 §4, CA-16 a CA-18)', () => {
  it('primera vez: "Usar otra cuenta" cierra la sesión (no hay menú para salir)', async () => {
    sesion = conSesion(true)
    render(arbol(authFalso()))
    await userEvent.click(screen.getByRole('button', { name: 'Usar otra cuenta' }))
    expect(cerrarSesion).toHaveBeenCalledOnce()
  })

  it('sin sesión → /acceso', () => {
    sesion = { cargando: false, usuario: null, rol: null, necesitaClave: false }
    render(arbol(authFalso()))
    expect(screen.getByText('pantalla login')).toBeInTheDocument()
  })

  it('CA-23: sin sesión porque el enlace venció o ya se usó → /acceso con el aviso del enlace', () => {
    sesion = { cargando: false, usuario: null, rol: null, necesitaClave: false }
    render(arbol(authFalso(), undefined, '#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid'))
    expect(screen.getByText('pantalla login?motivo=enlace')).toBeInTheDocument()
  })

  it('primera vez: "Crea tu contraseña"; si ya tenía: "Crea una contraseña nueva"', () => {
    sesion = conSesion(true)
    const { unmount } = render(arbol(authFalso()))
    expect(screen.getByRole('heading', { name: 'Crea tu contraseña' })).toBeInTheDocument()
    expect(screen.getByLabelText('Contraseña nueva')).toHaveAttribute('autocomplete', 'new-password')
    expect(screen.getByText('Mínimo 8 caracteres.')).toBeInTheDocument()
    unmount()
    sesion = conSesion(false)
    render(arbol(authFalso()))
    expect(screen.getByRole('heading', { name: 'Crea una contraseña nueva' })).toBeInTheDocument()
  })

  it('al recargar /acceso/clave el título se decide cuando termina de cargar la sesión (revisor)', () => {
    sesion = { cargando: true, usuario: null, rol: null, necesitaClave: false }
    const auth = authFalso()
    const { rerender } = render(arbol(auth))
    sesion = conSesion(true)
    rerender(arbol(auth))
    expect(screen.getByRole('heading', { name: 'Crea tu contraseña' })).toBeInTheDocument()
  })

  it('CA-18: corta o distinta → mensaje y no llama a Supabase', async () => {
    sesion = conSesion(true)
    const auth = authFalso()
    render(arbol(auth))
    await escribir('1234567', '1234567')
    expect(screen.getByText('Usa al menos 8 caracteres.')).toBeInTheDocument()
    await userEvent.clear(screen.getByLabelText('Contraseña nueva'))
    await userEvent.clear(screen.getByLabelText('Repite la contraseña'))
    await escribir('cocoa-2026', 'cocoa-2027')
    expect(screen.getByText('Las contraseñas no coinciden.')).toBeInTheDocument()
    expect(auth.updateUser).not.toHaveBeenCalled()
  })

  it('CA-16: guarda con la marca password_set y, cuando la sesión se actualiza, vuelve a donde iba', async () => {
    sesion = conSesion(true)
    const auth = authFalso()
    const { rerender } = render(arbol(auth, '/reservas'))
    await escribir('cocoa-2026', 'cocoa-2026')
    expect(auth.updateUser).toHaveBeenCalledWith({ password: 'cocoa-2026', data: { password_set: true } })
    // Hasta que llegue USER_UPDATED no se navega (GuardiaRol lo devolvería aquí).
    expect(screen.queryByText('pantalla reservas')).not.toBeInTheDocument()
    sesion = conSesion(false)
    rerender(arbol(auth, '/reservas'))
    expect(screen.getByText('pantalla reservas')).toBeInTheDocument()
  })

  it('CA-17: al cambiarla (ya tenía) va al inicio de su rol', async () => {
    sesion = conSesion(false)
    render(arbol(authFalso()))
    await escribir('cocoa-2026', 'cocoa-2026')
    expect(await screen.findByText('pantalla inicio')).toBeInTheDocument()
  })

  it('errores de Supabase sin texto técnico: igual a la anterior y sin red', async () => {
    sesion = conSesion(false)
    const { unmount } = render(arbol(authFalso({ error: { code: 'same_password', status: 422 } })))
    await escribir('cocoa-2026', 'cocoa-2026')
    expect(screen.getByRole('alert')).toHaveTextContent('La contraseña nueva tiene que ser distinta de la anterior.')
    unmount()
    const auth = { updateUser: vi.fn<ClienteAuthClave['updateUser']>().mockRejectedValue(new TypeError('Failed to fetch')) }
    render(arbol(auth))
    await escribir('cocoa-2026', 'cocoa-2026')
    expect(screen.getByRole('alert')).toHaveTextContent('No pudimos conectarnos.')
  })

  it('CA-13: en inglés no queda nada en español', async () => {
    await i18n.changeLanguage('en')
    sesion = conSesion(true)
    render(arbol(authFalso()))
    expect(screen.getByRole('heading', { name: 'Create your password' })).toBeInTheDocument()
    expect(document.body.textContent).not.toMatch(/contraseña|correo|Guardar/i)
  })
})
