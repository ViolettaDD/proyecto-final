import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AuthProvider, useSession } from '../../../src/app/AuthProvider'

// Supabase falso: controlamos cuándo responde cada lectura de `profiles`.
const h = vi.hoisted(() => ({
  alCambiar: null as null | ((evento: string, sesion: unknown) => void),
  getSession: vi.fn(),
  signOut: vi.fn(),
  maybeSingle: vi.fn(),
  from: vi.fn(),
}))
vi.mock('../../../src/lib/supabase', () => ({
  supabaseConfigurado: true,
  supabase: {
    auth: {
      getSession: h.getSession,
      signOut: h.signOut,
      onAuthStateChange: (cb: (evento: string, sesion: unknown) => void) => {
        h.alCambiar = cb
        return { data: { subscription: { unsubscribe: () => {} } } }
      },
    },
    from: h.from,
  },
}))

const usuario = { id: 'u-1', app_metadata: { role: 'student' } }
const fila = {
  email: 'ana@usfq.edu.ec',
  full_name: 'Ana',
  student_code: null,
  role: 'student',
  account_status: 'active',
  blocked_until: null,
  block_reason: null,
}

function diferido<T>() {
  let resolver!: (v: T) => void
  const promesa = new Promise<T>((r) => (resolver = r))
  return { promesa, resolver }
}

function Ver() {
  const s = useSession()
  return (
    <>
      <p data-testid="sesion">
        {s.cargando ? 'cargando' : s.usuario ? `dentro:${s.perfil?.nombre ?? '-'}` : `fuera:${s.motivoCierre ?? '-'}`}
      </p>
      <button onClick={() => void s.cerrarSesion()}>salir</button>
      <button onClick={() => void s.recargarPerfil()}>recargar</button>
    </>
  )
}

const texto = () => screen.getByTestId('sesion').textContent

beforeEach(() => {
  vi.clearAllMocks()
  h.getSession.mockResolvedValue({ data: { session: { user: usuario } } })
  h.signOut.mockResolvedValue({ error: null })
  h.from.mockImplementation(() => ({ select: () => ({ eq: () => ({ maybeSingle: h.maybeSingle }) }) }))
})

afterEach(() => {
  localStorage.clear()
})

describe('AuthProvider (spec 01 §6)', () => {
  it('una lectura de perfil vieja NO revive la sesión después de SIGNED_OUT (revisor)', async () => {
    const lectura = diferido<{ data: unknown; error: null }>()
    h.maybeSingle.mockReturnValueOnce(lectura.promesa)
    render(
      <AuthProvider>
        <Ver />
      </AuthProvider>,
    )
    await waitFor(() => expect(h.maybeSingle).toHaveBeenCalledOnce())
    act(() => h.alCambiar?.('SIGNED_OUT', null))
    await waitFor(() => expect(texto()).toBe('fuera:-'))
    await act(async () => {
      lectura.resolver({ data: fila, error: null })
      await lectura.promesa
    })
    expect(texto()).toBe('fuera:-')
  })

  it('cerrar sesión es local (un fallo de red no deja la app colgada)', async () => {
    h.maybeSingle.mockResolvedValue({ data: fila, error: null })
    render(
      <AuthProvider>
        <Ver />
      </AuthProvider>,
    )
    await waitFor(() => expect(texto()).toBe('dentro:Ana'))
    await userEvent.click(screen.getByRole('button', { name: 'salir' }))
    expect(h.signOut).toHaveBeenCalledWith({ scope: 'local' })
  })

  it('dada de baja → cierra local y guarda el motivo', async () => {
    h.maybeSingle.mockResolvedValue({ data: { ...fila, account_status: 'deactivated' }, error: null })
    render(
      <AuthProvider>
        <Ver />
      </AuthProvider>,
    )
    await waitFor(() => expect(h.signOut).toHaveBeenCalledWith({ scope: 'local' }))
    act(() => h.alCambiar?.('SIGNED_OUT', null))
    await waitFor(() => expect(texto()).toBe('fuera:baja'))
  })

  it('una sesión guardada sin uso por más de 1 h se cierra local y el login dice por qué (CA-9)', async () => {
    const hace = (min: number) => Date.now() - min * 60_000
    localStorage.setItem('acceso.ultimaActividad', String(hace(120)))
    h.getSession.mockResolvedValue({
      data: { session: { user: { ...usuario, last_sign_in_at: new Date(hace(180)).toISOString() } } },
    })
    h.maybeSingle.mockResolvedValue({ data: fila, error: null })
    render(
      <AuthProvider>
        <Ver />
      </AuthProvider>,
    )
    await waitFor(() => expect(h.signOut).toHaveBeenCalledWith({ scope: 'local' }))
    act(() => h.alCambiar?.('SIGNED_OUT', null))
    await waitFor(() => expect(texto()).toBe('fuera:inactividad'))
    // RN-08: el cierre solo lee el perfil y cierra local; no toca el carrito ni escribe nada.
    expect(h.from.mock.calls.map((c) => c[0])).toEqual(['profiles'])
    expect(h.signOut).toHaveBeenCalledTimes(1)
  })

  it('una sesión recién iniciada no se cierra por inactividad', async () => {
    localStorage.setItem('acceso.ultimaActividad', String(Date.now() - 300 * 60_000))
    h.getSession.mockResolvedValue({
      data: { session: { user: { ...usuario, last_sign_in_at: new Date().toISOString() } } },
    })
    h.maybeSingle.mockResolvedValue({ data: fila, error: null })
    render(
      <AuthProvider>
        <Ver />
      </AuthProvider>,
    )
    await waitFor(() => expect(texto()).toBe('dentro:Ana'))
    expect(h.signOut).not.toHaveBeenCalled()
  })

  it('un admin no se cierra por inactividad (H-2 y CA-9 son del estudiante)', async () => {
    localStorage.setItem('acceso.ultimaActividad', String(Date.now() - 120 * 60_000))
    h.getSession.mockResolvedValue({
      data: { session: { user: { id: 'a-1', app_metadata: { role: 'admin' }, last_sign_in_at: new Date(Date.now() - 180 * 60_000).toISOString() } } },
    })
    h.maybeSingle.mockResolvedValue({ data: { ...fila, role: 'admin' }, error: null })
    render(
      <AuthProvider>
        <Ver />
      </AuthProvider>,
    )
    await waitFor(() => expect(texto()).toBe('dentro:Ana'))
    expect(h.signOut).not.toHaveBeenCalled()
  })

  it('si falla la red al recargar, conserva el perfil anterior (revisor)', async () => {
    h.maybeSingle
      .mockResolvedValueOnce({ data: fila, error: null })
      .mockResolvedValueOnce({ data: null, error: { message: 'Failed to fetch' } })
    render(
      <AuthProvider>
        <Ver />
      </AuthProvider>,
    )
    await waitFor(() => expect(texto()).toBe('dentro:Ana'))
    await userEvent.click(screen.getByRole('button', { name: 'recargar' }))
    await waitFor(() => expect(h.maybeSingle).toHaveBeenCalledTimes(2))
    expect(texto()).toBe('dentro:Ana')
  })

  it('necesitaClave sigue a user_metadata.password_set y se actualiza con USER_UPDATED (spec 01 §4)', async () => {
    h.maybeSingle.mockResolvedValue({ data: fila, error: null })
    function VerClave() {
      const s = useSession()
      return <p data-testid="clave">{s.usuario ? String(s.necesitaClave) : 'fuera'}</p>
    }
    render(
      <AuthProvider>
        <VerClave />
      </AuthProvider>,
    )
    await waitFor(() => expect(screen.getByTestId('clave').textContent).toBe('true'))
    act(() =>
      h.alCambiar?.('USER_UPDATED', { user: { ...usuario, user_metadata: { password_set: true } } }),
    )
    await waitFor(() => expect(screen.getByTestId('clave').textContent).toBe('false'))
  })
})
