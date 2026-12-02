import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import i18n from '../../../src/i18n'
import { PaginaAcceso, type ClienteAuthOtp } from '../../../src/features/acceso/PaginaAcceso'
import { destinoTrasEntrar } from '../../../src/features/acceso/destino'

function authFalso(envio: { error: unknown } = { error: null }, verificacion: { error: unknown } = { error: null }) {
  return {
    signInWithOtp: vi.fn<ClienteAuthOtp['signInWithOtp']>().mockResolvedValue(envio),
    verifyOtp: vi.fn<ClienteAuthOtp['verifyOtp']>().mockResolvedValue(verificacion),
    signInWithPassword: vi.fn<ClienteAuthOtp['signInWithPassword']>().mockResolvedValue(verificacion),
  }
}

function pintar(auth: ClienteAuthOtp, ruta = '/acceso') {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <PaginaAcceso auth={auth} />
    </MemoryRouter>,
  )
}

async function pedirCodigo(correo: string) {
  await userEvent.type(screen.getByLabelText('Correo institucional'), correo)
  await userEvent.click(screen.getByRole('button', { name: 'Enviar código' }))
}

afterEach(async () => {
  await i18n.changeLanguage('es')
})

describe('Login con código (spec 01 §4)', () => {
  it('tiene título, aviso institucional y nada de "Crear cuenta" ni Google (RN-02, RN-03)', () => {
    pintar(authFalso())
    expect(screen.getByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
    expect(screen.getByText('Acceso exclusivo con correo institucional')).toBeInTheDocument()
    expect(screen.queryByText(/crear cuenta/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/google|microsoft/i)).not.toBeInTheDocument()
    expect(screen.queryByLabelText(/contraseña/i)).not.toBeInTheDocument()
  })

  it('"Entrar con clave": envía correo y clave; el error no delata si la cuenta existe; se puede volver al código', async () => {
    const auth = authFalso({ error: null }, { error: { code: 'invalid_credentials', status: 400 } })
    pintar(auth)
    await userEvent.click(screen.getByRole('button', { name: 'Entrar con clave' }))
    await userEvent.type(screen.getByLabelText('Correo institucional'), 'Ana@usfq.edu.ec')
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Escribe tu clave.')
    expect(auth.signInWithPassword).not.toHaveBeenCalled()
    expect(screen.getByLabelText('Clave')).toHaveAttribute('type', 'password')
    await userEvent.type(screen.getByLabelText('Clave'), 'secreta')
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(auth.signInWithPassword).toHaveBeenCalledWith({ email: 'ana@usfq.edu.ec', password: 'secreta' })
    expect(screen.getByRole('alert')).toHaveTextContent('El correo o la clave no son correctos.')
    await userEvent.click(screen.getByRole('button', { name: 'Entrar con código' }))
    expect(screen.queryByLabelText('Clave')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Enviar código' })).toBeInTheDocument()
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
    expect(screen.getByRole('button', { name: 'Send code' })).toBeInTheDocument()
    expect(document.body.textContent).not.toMatch(/correo|código|Iniciar/i)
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
