import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import i18n from '../../../src/i18n'
import { fechaEnGuayaquil } from '../../../src/lib/fechas'

const sesion = vi.hoisted(() => ({ usuario: null as null | { user_metadata: Record<string, unknown> } }))
vi.mock('../../../src/app/AuthProvider', () => ({
  useSession: () => ({ cargando: false, usuario: sesion.usuario, rol: 'student', estadoCuenta: 'active', simulada: true, cerrarSesion: async () => {} }),
}))

// Feriados fijos: sin esto la prueba depende de si hay Supabase configurado y de cuándo llega la respuesta.
const feriadosFijos = vi.hoisted(() => new Map([['2026-12-25', { es: 'Navidad', en: 'Christmas' }]]))
vi.mock('../../../src/features/reservas/feriados', async (original) => ({
  ...(await original<typeof import('../../../src/features/reservas/feriados')>()),
  useFeriados: () => feriadosFijos,
}))

const { PaginaInicio } = await import('../../../src/features/catalogo/PaginaInicio')

function Ubicacion() {
  const l = useLocation()
  return <p data-testid="ubicacion">{l.pathname + l.search}</p>
}

function montar() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<PaginaInicio />} />
        <Route path="/explorar" element={<Ubicacion />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('Inicio del estudiante (CA-1 a CA-5)', () => {
  beforeEach(() => {
    // Martes 1 dic 2026, 10:00 en Guayaquil. Solo se finge la fecha.
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(fechaEnGuayaquil(2026, 12, 1, 10, 0))
    sesion.usuario = null
  })
  afterEach(async () => {
    vi.useRealTimers()
    await i18n.changeLanguage('es')
  })

  it('saluda con el nombre si lo hay, y si no solo "Hola" (CA-2)', () => {
    const { unmount } = montar()
    expect(screen.getByText('Hola')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: '¿Qué necesitas reservar?' })).toBeInTheDocument()
    unmount()
    sesion.usuario = { user_metadata: { full_name: 'Ana Pérez' } }
    montar()
    expect(screen.getByText('Hola, Ana Pérez')).toBeInTheDocument()
  })

  it('"Selecciona la fecha" abre días laborables y horas de 08:30 a 17:00 (CA-3)', async () => {
    const usuario = userEvent.setup()
    montar()
    const fila = screen.getByRole('button', { name: /Selecciona la fecha/ })
    expect(fila).toHaveAttribute('aria-expanded', 'false')
    await usuario.click(fila)
    expect(fila).toHaveAttribute('aria-expanded', 'true')
    const retiro = screen.getByRole('group', { name: 'Retiro' })
    const horas = within(within(retiro).getByLabelText('Hora')).getAllByRole('option').map((o) => o.textContent)
    expect(horas[0]).toBe('08:30')
    expect(horas.at(-1)).toBe('17:00')
    expect(horas).toHaveLength(18)
    expect(within(retiro).getByRole('button', { name: 'Día mar 1 dic' })).toBeInTheDocument()
    // Calendario: solo días laborables desde hoy.
    expect(screen.getByRole('button', { name: 'martes 1 de diciembre de 2026' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'sábado 5 de diciembre de 2026' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'domingo 6 de diciembre de 2026' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Mes anterior' })).toBeDisabled()
    expect(horas.some((h) => /AM|PM/.test(h ?? ''))).toBe(false)
  })

  it('"Buscar disponibilidad" lleva a Explorar con la fecha en la URL (CA-1)', async () => {
    const usuario = userEvent.setup()
    montar()
    await usuario.click(screen.getByRole('button', { name: /Selecciona la fecha/ }))
    await usuario.selectOptions(within(screen.getByRole('group', { name: 'Retiro' })).getByLabelText('Hora'), '11:00')
    await usuario.selectOptions(within(screen.getByRole('group', { name: 'Devolución' })).getByLabelText('Hora'), '13:00')
    await usuario.click(screen.getByRole('button', { name: 'Buscar disponibilidad' }))
    const params = new URLSearchParams(screen.getByTestId('ubicacion').textContent?.split('?')[1])
    expect(params.get('inicio')).toBe(fechaEnGuayaquil(2026, 12, 1, 11, 0).toISOString())
    expect(params.get('fin')).toBe(fechaEnGuayaquil(2026, 12, 1, 13, 0).toISOString())
  })

  it('calendario: se elige retiro y luego devolución, también en otro mes y sin tope de 30 días', async () => {
    const usuario = userEvent.setup()
    montar()
        await usuario.click(screen.getByRole('button', { name: /Selecciona la fecha/ }))
    await screen.findByRole('button', { name: /feriado: Navidad/ }) // espera los feriados: al llegar, el selector se reinicia
    await usuario.click(screen.getByRole('button', { name: 'jueves 10 de diciembre de 2026' }))
    expect(screen.getByText('Elige el día de devolución')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'miércoles 9 de diciembre de 2026' })).toBeDisabled() // antes del retiro
    await usuario.selectOptions(screen.getByLabelText('Año'), '2027')
    await usuario.selectOptions(screen.getByLabelText('Mes'), 'febrero')
    await usuario.click(screen.getByRole('button', { name: 'lunes 15 de febrero de 2027' }))
    await usuario.click(screen.getByRole('button', { name: 'Buscar disponibilidad' }))
    const params = new URLSearchParams(screen.getByTestId('ubicacion').textContent?.split('?')[1])
    expect(params.get('inicio')).toContain('2026-12-10')
    expect(params.get('fin')).toContain('2027-02-15')
  })

  it('si la devolución no es después del retiro, avisa y no navega (CA-4)', async () => {
    const usuario = userEvent.setup()
    montar()
    await usuario.click(screen.getByRole('button', { name: /Selecciona la fecha/ }))
    await usuario.selectOptions(within(screen.getByRole('group', { name: 'Retiro' })).getByLabelText('Hora'), '12:00')
    await usuario.selectOptions(within(screen.getByRole('group', { name: 'Devolución' })).getByLabelText('Hora'), '10:00')
    await usuario.click(screen.getByRole('button', { name: 'Buscar disponibilidad' }))
    expect(screen.getByRole('alert')).toHaveTextContent('La devolución tiene que ser después del retiro.')
    // Solo se marca el grupo con el problema (la devolución).
    expect(within(screen.getByRole('group', { name: 'Devolución' })).getByLabelText('Hora')).toHaveAttribute('aria-invalid', 'true')
    expect(within(screen.getByRole('group', { name: 'Retiro' })).getByLabelText('Hora')).not.toHaveAttribute('aria-invalid')
    expect(screen.queryByTestId('ubicacion')).not.toBeInTheDocument()
  })

  it('Explora por categoría: Equipos, Kits y Espacios abren Explorar (CA-5)', () => {
    montar()
    expect(screen.getByRole('heading', { name: 'Explora por categoría' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Equipos' })).toHaveAttribute('href', '/explorar?vista=productos')
    expect(screen.getByRole('link', { name: 'Kits' })).toHaveAttribute('href', '/explorar?vista=kits&tipo=kit')
    expect(screen.getByRole('link', { name: 'Espacios' })).toHaveAttribute('href', '/explorar?vista=kits&tipo=space')
  })

  it('en inglés no queda nada en español (CA-20)', async () => {
    const usuario = userEvent.setup()
    await i18n.changeLanguage('en')
    montar()
    await usuario.click(screen.getByRole('button', { name: /Select the date/ }))
    expect(screen.getByRole('heading', { level: 1, name: 'What do you need to book?' })).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Day Tue, Dec 1' })).toHaveLength(2) // retiro y devolución
    const texto = document.body.textContent ?? ''
    for (const palabra of ['Selecciona', 'Retiro', 'Devolución', 'Hola', 'Equipos', 'Espacios', 'mar 1 dic']) {
      expect(texto).not.toContain(palabra)
    }
  })
})
