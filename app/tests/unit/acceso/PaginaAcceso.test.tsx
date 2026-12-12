import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import type { User } from '@supabase/supabase-js'
import i18n from '../../../src/i18n'
import type { Sesion } from '../../../src/app/AuthProvider'
import { PaginaAcceso, type ClienteAuthOtp } from '../../../src/features/acceso/PaginaAcceso'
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

function authFalso(envio: { error: unknown } = { error: null }, verificacion: { error: unknown } = { error: null }) {
  return {
    signInWithOtp: vi.fn<ClienteAuthOtp['signInWithOtp']>().mockResolvedValue(envio),
    verifyOtp: vi.fn<ClienteAuthOtp['verifyOtp']>().mockResolvedValue(verificacion),
    signInWithPassword: vi.fn<ClienteAuthOtp['signInWithPassword']>().mockResolvedValue(verificacion),
  }
}

function arbol(auth: ClienteAuthOtp, ruta: string) {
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

function pintar(auth: ClienteAuthOtp, ruta = '/acceso') {
  return render(arbol(auth, ruta))
}

const TEXTO_CON_CODIGO = '¿Es tu primera vez o no recuerdas tu contraseña? Entra con un código'

async function pedirCodigo(correo: string) {
  await userEvent.click(screen.getByRole('button', { name: TEXTO_CON_CODIGO }))
  await userEvent.type(screen.getByLabelText('Correo institucional'), correo)
  await userEvent.click(screen.getByRole('button', { name: 'Enviar código' }))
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

  it('desde el código se puede volver a la contraseña', async () => {
    pintar(authFalso())
    await userEvent.click(screen.getByRole('button', { name: TEXTO_CON_CODIGO }))
    expect(screen.queryByLabelText('Contraseña')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Entrar con mi contraseña' }))
    expect(screen.getByLabelText('Contraseña')).toBeInTheDocument()
  })
})

describe('Login con código: primera vez y "olvidé mi contraseña" (spec 01 §4.1)', () => {
  it('CA-16 / CA-17: al verificar el código va a crear la contraseña, aunque ya tuviera una', async () => {
    const auth = authFalso()
    const { rerender } = pintar(auth)
    await pedirCodigo('ana@usfq.edu.ec')
    await userEvent.type(screen.getByLabelText('Código de acceso'), '12345678')
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(auth.verifyOtp).toHaveBeenCalled()
    // AuthProvider recibe SIGNED_IN: la persona ya tenía contraseña (olvidó la suya).
    sesion = conSesion(false)
    rerender(arbol(auth, '/acceso'))
    expect(screen.getByText('pantalla crear clave')).toBeInTheDocument()
  })

  it('CA-3: correo no institucional → mensaje y no llama a Supabase', async () => {
    const auth = authFalso()
    pintar(auth)
    await pedirCodigo('ana@gmail.com')
    expect(screen.getByText('Usa tu correo de la USFQ.')).toBeInTheDocument()
    expect(auth.signInWithOtp).not.toHaveBeenCalled()
  })

  it('CA-1: pide el código sin crear usuarios y pasa al paso del código', async () => {
    const auth = authFalso()
    pintar(auth)
    await pedirCodigo(' Ana@USFQ.edu.ec ')
    expect(auth.signInWithOtp).toHaveBeenCalledWith({
      email: 'ana@usfq.edu.ec',
      options: { shouldCreateUser: false },
    })
    expect(screen.getByText(/Si tu correo está registrado, te enviamos un código de acceso/)).toBeInTheDocument()
    expect(screen.getByLabelText('Código de acceso')).toHaveAttribute('autocomplete', 'one-time-code')
  })

  it('CA-2: correo sin cuenta → exactamente el mismo texto que el caso feliz', async () => {
    pintar(authFalso({ error: { code: 'otp_disabled', status: 422, message: 'Signups not allowed for otp' } }))
    await pedirCodigo('nadie@usfq.edu.ec')
    expect(screen.getByText(/Si tu correo está registrado, te enviamos un código de acceso/)).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('límite por correo (solo cuentas reales) → mismo texto que el feliz, no delata la cuenta', async () => {
    pintar(authFalso({ error: { code: 'over_email_send_rate_limit', status: 429 } }))
    await pedirCodigo('ana@usfq.edu.ec')
    expect(screen.getByText(/Si tu correo está registrado, te enviamos un código de acceso/)).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('límite por IP → se avisa (igual para todos los correos)', async () => {
    pintar(authFalso({ error: { code: 'over_request_rate_limit', status: 429 } }))
    await pedirCodigo('ana@usfq.edu.ec')
    expect(screen.getByRole('alert')).toHaveTextContent('Pediste muchos códigos seguidos')
    expect(screen.queryByLabelText('Código de acceso')).not.toBeInTheDocument()
  })

  it('desde la URL solo se acepta el motivo de inactividad (no se puede falsear "baja")', () => {
    pintar(authFalso(), '/acceso?motivo=baja')
    expect(screen.queryByText(/dada de baja/)).not.toBeInTheDocument()
  })

  it('código con letras → mensaje y no verifica', async () => {
    const auth = authFalso()
    pintar(auth)
    await pedirCodigo('ana@usfq.edu.ec')
    await userEvent.type(screen.getByLabelText('Código de acceso'), '1234a678')
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(screen.getByText('Escribe el código que te enviamos, solo con números.')).toBeInTheDocument()
    expect(auth.verifyOtp).not.toHaveBeenCalled()
  })

  it('código de menos de 6 dígitos → mensaje y no verifica', async () => {
    const auth = authFalso()
    pintar(auth)
    await pedirCodigo('ana@usfq.edu.ec')
    await userEvent.type(screen.getByLabelText('Código de acceso'), '12345')
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(screen.getByText('Escribe el código que te enviamos, solo con números.')).toBeInTheDocument()
    expect(auth.verifyOtp).not.toHaveBeenCalled()
  })

  it('acepta el código de 8 dígitos de Supabase y verifica con type email', async () => {
    const auth = authFalso()
    pintar(auth)
    await pedirCodigo('ana@usfq.edu.ec')
    await userEvent.type(screen.getByLabelText('Código de acceso'), '12345678')
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(auth.verifyOtp).toHaveBeenCalledWith({ email: 'ana@usfq.edu.ec', token: '12345678', type: 'email' })
  })

  it('acepta los extremos: 6 y 10 dígitos', async () => {
    for (const token of ['123456', '1234567890']) {
      const auth = authFalso()
      const { unmount } = pintar(auth)
      await pedirCodigo('ana@usfq.edu.ec')
      await userEvent.type(screen.getByLabelText('Código de acceso'), token)
      await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
      expect(auth.verifyOtp).toHaveBeenCalledWith({ email: 'ana@usfq.edu.ec', token, type: 'email' })
      unmount()
    }
  })

  it('el campo no deja escribir más de 10 dígitos', async () => {
    pintar(authFalso())
    await pedirCodigo('ana@usfq.edu.ec')
    const campo = screen.getByLabelText('Código de acceso')
    expect(campo).toHaveAttribute('maxlength', '10')
    await userEvent.type(campo, '123456789012')
    expect(campo).toHaveValue('1234567890')
  })

  it('al pegar el código con espacios o saltos de línea, se limpian', async () => {
    const auth = authFalso()
    pintar(auth)
    await pedirCodigo('ana@usfq.edu.ec')
    const campo = screen.getByLabelText('Código de acceso')
    await userEvent.click(campo)
    await userEvent.paste('  12345678 \n')
    expect(campo).toHaveValue('12345678')
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(auth.verifyOtp).toHaveBeenCalledWith({ email: 'ana@usfq.edu.ec', token: '12345678', type: 'email' })
  })

  it('CA-4: código vencido o incorrecto → mensaje claro', async () => {
    const auth = authFalso({ error: null }, { error: { code: 'otp_expired', status: 403 } })
    pintar(auth)
    await pedirCodigo('ana@usfq.edu.ec')
    await userEvent.type(screen.getByLabelText('Código de acceso'), '123456')
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(auth.verifyOtp).toHaveBeenCalledWith({ email: 'ana@usfq.edu.ec', token: '123456', type: 'email' })
    expect(screen.getByRole('alert')).toHaveTextContent('El código no es válido o ya venció. Pide uno nuevo.')
  })

  it('reenviar empieza desactivado (60 s)', async () => {
    pintar(authFalso())
    await pedirCodigo('ana@usfq.edu.ec')
    expect(screen.getByRole('button', { name: 'Reenviar código' })).toBeDisabled()
  })

  it('muestra el motivo de inactividad que llega por la URL', () => {
    pintar(authFalso(), '/acceso?motivo=inactividad')
    expect(screen.getByText(/1 hora sin actividad. Tu carrito sigue guardado/)).toBeInTheDocument()
  })

  it('CA-13: en inglés no queda nada en español', async () => {
    await i18n.changeLanguage('en')
    pintar(authFalso())
    expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument() // igual que el humo e2e
    expect(screen.getByLabelText('Password')).toBeInTheDocument()
    expect(document.body.textContent).not.toMatch(/correo|código|contraseña|Iniciar/i)
    await userEvent.click(screen.getByRole('button', { name: 'First time or forgot your password? Log in with a code' }))
    expect(screen.getByRole('button', { name: 'Send code' })).toBeInTheDocument()
    expect(document.body.textContent).not.toMatch(/correo|código|contraseña|Iniciar/i)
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
