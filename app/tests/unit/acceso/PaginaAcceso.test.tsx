import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import type { User } from '@supabase/supabase-js'
import i18n from '../../../src/i18n'
import type { Sesion } from '../../../src/app/AuthProvider'
import { PaginaAcceso, type ClienteAuthAcceso } from '../../../src/features/acceso/PaginaAcceso'
import { destinoTrasEntrar } from '../../../src/features/acceso/destino'

// Sesión controlada por cada prueba (sin AuthProvider real).
const sinSesion: Partial<Sesion> = { usuario: null, rol: null, motivoCierre: null, necesitaClave: false }
let sesion: Partial<Sesion> = sinSesion
vi.mock('../../../src/app/AuthProvider', () => ({ useSession: () => sesion }))
const conSesion = (necesitaClave: boolean): Partial<Sesion> => ({
  usuario: { id: 'u1' } as User,
  rol: 'student',
  motivoCierre: null,
  necesitaClave,
})

function authFalso(envio: { error: unknown } = { error: null }, entrada: { error: unknown } = { error: null }) {
  return {
    signInWithOtp: vi.fn<ClienteAuthAcceso['signInWithOtp']>().mockResolvedValue(envio),
    signInWithPassword: vi.fn<ClienteAuthAcceso['signInWithPassword']>().mockResolvedValue(entrada),
  }
}

function arbol(auth: ClienteAuthAcceso, ruta: string) {
  return (
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route path="/acceso" element={<PaginaAcceso auth={auth} />} />
        <Route path="/acceso/clave" element={<p>pantalla crear clave</p>} />
        <Route path="/" element={<p>pantalla inicio</p>} />
      </Routes>
    </MemoryRouter>
  )
}

function pintar(auth: ClienteAuthAcceso, ruta = '/acceso') {
  return render(arbol(auth, ruta))
}

const TEXTO_CON_ENLACE = '¿Es tu primera vez o no recuerdas tu contraseña? Entra con un enlace a tu correo'

async function pedirEnlace(correo: string) {
  await userEvent.click(screen.getByRole('button', { name: TEXTO_CON_ENLACE }))
  await userEvent.type(screen.getByLabelText('Correo institucional'), correo)
  await userEvent.click(screen.getByRole('button', { name: 'Enviar enlace' }))
}

afterEach(async () => {
  sesion = sinSesion
  await i18n.changeLanguage('es')
})

describe('Login con contraseña (spec 01 §4, D-48)', () => {
  it('empieza con correo y contraseña, sin "Crear cuenta" ni Google (RN-02)', () => {
    pintar(authFalso())
    expect(screen.getByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
    expect(screen.getByText('Acceso exclusivo con correo institucional')).toBeInTheDocument()
    expect(screen.getByLabelText('Contraseña')).toHaveAttribute('type', 'password')
    expect(screen.getByLabelText('Contraseña')).toHaveAttribute('autocomplete', 'current-password')
    expect(screen.queryByText(/crear cuenta/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/google|microsoft/i)).not.toBeInTheDocument()
  })

  it('CA-15: contraseña vacía → aviso sin llamar; luego envía correo normalizado y contraseña', async () => {
    const auth = authFalso()
    pintar(auth)
    await userEvent.type(screen.getByLabelText('Correo institucional'), ' Ana@USFQ.edu.ec ')
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Escribe tu contraseña.')
    expect(auth.signInWithPassword).not.toHaveBeenCalled()
    await userEvent.type(screen.getByLabelText('Contraseña'), 'secreta-123')
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(auth.signInWithPassword).toHaveBeenCalledWith({ email: 'ana@usfq.edu.ec', password: 'secreta-123' })
  })

  it('CA-15: clave mala, correo sin alta o cuenta de baja → el mismo mensaje', async () => {
    for (const code of ['invalid_credentials', 'user_not_found', 'user_banned']) {
      const { unmount } = pintar(authFalso({ error: null }, { error: { code, status: 400 } }))
      await userEvent.type(screen.getByLabelText('Correo institucional'), 'ana@usfq.edu.ec')
      await userEvent.type(screen.getByLabelText('Contraseña'), 'secreta-123')
      await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
      expect(screen.getByRole('alert')).toHaveTextContent('El correo o la contraseña no son correctos.')
      unmount()
    }
  })

  it('correo no institucional con contraseña → mensaje y no llama a Supabase', async () => {
    const auth = authFalso()
    pintar(auth)
    await userEvent.type(screen.getByLabelText('Correo institucional'), 'ana@gmail.com')
    await userEvent.type(screen.getByLabelText('Contraseña'), 'secreta-123')
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(screen.getByText('Usa tu correo de la USFQ.')).toBeInTheDocument()
    expect(auth.signInWithPassword).not.toHaveBeenCalled()
  })

  it('con sesión y contraseña creada → va al inicio de su rol', () => {
    sesion = conSesion(false)
    pintar(authFalso())
    expect(screen.getByText('pantalla inicio')).toBeInTheDocument()
  })

  it('con sesión y sin contraseña → va a crear la contraseña (CA-16)', () => {
    sesion = conSesion(true)
    pintar(authFalso())
    expect(screen.getByText('pantalla crear clave')).toBeInTheDocument()
  })

  it('desde el enlace se puede volver a la contraseña', async () => {
    pintar(authFalso())
    await userEvent.click(screen.getByRole('button', { name: TEXTO_CON_ENLACE }))
    expect(screen.queryByLabelText('Contraseña')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Entrar con mi contraseña' }))
    expect(screen.getByLabelText('Contraseña')).toBeInTheDocument()
  })
})

describe('Login con enlace al correo: primera vez y "olvidé mi contraseña" (spec 01 §4.1)', () => {
  it('CA-1: pide el enlace sin crear usuarios y con regreso a crear la contraseña', async () => {
    const auth = authFalso()
    pintar(auth)
    await pedirEnlace(' Ana@USFQ.edu.ec ')
    expect(auth.signInWithOtp).toHaveBeenCalledWith({
      email: 'ana@usfq.edu.ec',
      options: { shouldCreateUser: false, emailRedirectTo: `${window.location.origin}/acceso/clave` },
    })
    expect(screen.getByRole('status')).toHaveTextContent('Si tu correo está registrado, te enviamos un enlace a ana@usfq.edu.ec.')
    expect(screen.getByText(/Ábrelo en el celular o la computadora donde quieras entrar/)).toBeInTheDocument()
  })

  it('no pide escribir ningún código', async () => {
    pintar(authFalso())
    await pedirEnlace('ana@usfq.edu.ec')
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(document.body.textContent).not.toMatch(/código/i)
  })

  it('CA-3: correo no institucional → mensaje y no llama a Supabase', async () => {
    const auth = authFalso()
    pintar(auth)
    await pedirEnlace('ana@gmail.com')
    expect(screen.getByText('Usa tu correo de la USFQ.')).toBeInTheDocument()
    expect(auth.signInWithOtp).not.toHaveBeenCalled()
  })

  it('CA-2: correo sin cuenta → exactamente el mismo texto que el caso feliz', async () => {
    pintar(authFalso({ error: { code: 'otp_disabled', status: 422, message: 'Signups not allowed for otp' } }))
    await pedirEnlace('nadie@usfq.edu.ec')
    expect(screen.getByRole('status')).toHaveTextContent('Si tu correo está registrado, te enviamos un enlace a nadie@usfq.edu.ec.')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('límite por correo (solo cuentas reales) → mismo texto que el feliz, no delata la cuenta', async () => {
    pintar(authFalso({ error: { code: 'over_email_send_rate_limit', status: 429 } }))
    await pedirEnlace('ana@usfq.edu.ec')
    expect(screen.getByRole('status')).toHaveTextContent('te enviamos un enlace')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('límite por IP → se avisa (igual para todos los correos)', async () => {
    pintar(authFalso({ error: { code: 'over_request_rate_limit', status: 429 } }))
    await pedirEnlace('ana@usfq.edu.ec')
    expect(screen.getByRole('alert')).toHaveTextContent('Pediste muchos enlaces seguidos')
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('reenviar empieza desactivado (60 s) y avisa cuánto falta', async () => {
    pintar(authFalso())
    await pedirEnlace('ana@usfq.edu.ec')
    expect(screen.getByRole('button', { name: 'Reenviar enlace' })).toBeDisabled()
    expect(screen.getByText('Puedes pedir otro enlace en 60 s.')).toBeInTheDocument()
  })

  it('pasados los 60 s se puede reenviar al mismo correo', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    try {
      const auth = authFalso()
      const usuario = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
      pintar(auth)
      await usuario.click(screen.getByRole('button', { name: TEXTO_CON_ENLACE }))
      await usuario.type(screen.getByLabelText('Correo institucional'), 'ana@usfq.edu.ec')
      await usuario.click(screen.getByRole('button', { name: 'Enviar enlace' }))
      // Espera a que el envío termine y empiece la cuenta de 60 s antes de adelantar el reloj.
      await screen.findByRole('status')
      for (let i = 0; i < 60; i++) await act(() => vi.advanceTimersByTime(1000))
      expect(screen.getByRole('button', { name: 'Reenviar enlace' })).toBeEnabled()
      await usuario.click(screen.getByRole('button', { name: 'Reenviar enlace' }))
      expect(auth.signInWithOtp).toHaveBeenCalledTimes(2)
      expect(auth.signInWithOtp).toHaveBeenLastCalledWith(expect.objectContaining({ email: 'ana@usfq.edu.ec' }))
    } finally {
      vi.useRealTimers()
    }
  })

  it('"Usar otro correo" vuelve al formulario del enlace', async () => {
    pintar(authFalso())
    await pedirEnlace('ana@usfq.edu.ec')
    await userEvent.click(screen.getByRole('button', { name: 'Usar otro correo' }))
    expect(screen.getByRole('button', { name: 'Enviar enlace' })).toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('CA-23: si el enlace ya no sirve, lo dice y abre directo el pedido de otro', async () => {
    pintar(authFalso(), '/acceso?motivo=enlace')
    expect(screen.getByText(/Ese enlace ya no sirve: venció, ya se usó o tu correo lo abrió para revisarlo/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Enviar enlace' })).toBeInTheDocument()
    // Si prefiere su contraseña, el aviso del enlace ya no aplica.
    await userEvent.click(screen.getByRole('button', { name: 'Entrar con mi contraseña' }))
    expect(screen.queryByText(/Ese enlace ya no sirve/)).not.toBeInTheDocument()
  })

  it('desde la URL no se puede falsear "baja"', () => {
    pintar(authFalso(), '/acceso?motivo=baja')
    expect(screen.queryByText(/dada de baja/)).not.toBeInTheDocument()
  })

  it('muestra el motivo de inactividad que llega por la URL', () => {
    pintar(authFalso(), '/acceso?motivo=inactividad')
    expect(screen.getByText(/1 hora sin actividad. Tu carrito sigue guardado/)).toBeInTheDocument()
  })

  it('CA-9: después del cierre por inactividad el login dice por qué', () => {
    sesion = { ...sinSesion, motivoCierre: 'inactividad' }
    pintar(authFalso())
    expect(screen.getByText(/1 hora sin actividad. Tu carrito sigue guardado/)).toBeInTheDocument()
  })

  it('CA-13: en inglés no queda nada en español', async () => {
    await i18n.changeLanguage('en')
    pintar(authFalso())
    expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument() // igual que el humo e2e
    expect(screen.getByLabelText('Password')).toBeInTheDocument()
    expect(document.body.textContent).not.toMatch(/correo|enlace|contraseña|Iniciar/i)
    await userEvent.click(screen.getByRole('button', { name: 'First time or forgot your password? Log in with a link to your email' }))
    await userEvent.type(screen.getByLabelText('Institutional email'), 'ana@usfq.edu.ec')
    await userEvent.click(screen.getByRole('button', { name: 'Send link' }))
    expect(screen.getByRole('status')).toHaveTextContent('If your email is registered, we sent a link to ana@usfq.edu.ec.')
    expect(document.body.textContent).not.toMatch(/correo|enlace|contraseña|Iniciar|Ábrelo/i)
  })
})

describe('destinoTrasEntrar', () => {
  it('va al inicio de su rol', () => {
    expect(destinoTrasEntrar('student', null)).toBe('/')
    expect(destinoTrasEntrar('admin', null)).toBe('/admin/hoy')
  })
  it('vuelve a la página de la que venía, pero nunca a /acceso ni a otra web', () => {
    expect(destinoTrasEntrar('student', '/reservas')).toBe('/reservas')
    expect(destinoTrasEntrar('student', '/acceso')).toBe('/')
    expect(destinoTrasEntrar('student', '//malo.com')).toBe('/')
    expect(destinoTrasEntrar('student', 'https://malo.com')).toBe('/')
  })
})
