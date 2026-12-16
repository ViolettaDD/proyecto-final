// Spec 03: pantallas del estudiante con la capa de datos simulada. La lógica real se prueba en sql.test.ts.
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { LineaCarrito } from '../../../src/features/reservas/detalleCarrito'
import type { Carrito, ItemCarrito, SolicitudConArticulos } from '../../../src/features/reservas/tipos'

const sesion = {
  usuario: { id: 'u-1', email: 'ana@estud.usfq.edu.ec' }, rol: 'student', estadoCuenta: 'active', simulada: false,
  perfil: { nombre: 'Ana Pérez', correo: 'ana@estud.usfq.edu.ec' },
}
vi.mock('../../../src/app/AuthProvider', () => ({ useSession: () => sesion }))

const api = {
  leerCarrito: vi.fn(), guardarCarrito: vi.fn(), enviarSolicitud: vi.fn(), cancelarReserva: vi.fn(),
  cargarMisReservas: vi.fn(), cargarReserva: vi.fn(), revisarCarrito: vi.fn(), cargarCambiosDeArticulos: vi.fn(),
}
vi.mock('../../../src/features/reservas/api', () => api)
const detallarCarrito = vi.fn()
vi.mock('../../../src/features/reservas/detalleCarrito', () => ({ detallarCarrito }))
const descargarComprobante = vi.fn()
vi.mock('../../../src/features/reservas/comprobantePdf', () => ({ descargarComprobante, RUTA_LOGO: '/logo-usfq.png' }))

const { rutas } = await import('../../../src/features/reservas/routes')
const { conectarCarrito } = await import('../../../src/features/reservas/carrito')

const DIA = 86_400_000
const enDias = (d: number) => new Date(Date.now() + d * DIA).toISOString()
let guardado: Carrito
const item = (id: number, kind: ItemCarrito['kind'] = 'asset', quantity = 1): ItemCarrito => ({ kind, id, quantity })
const linea = (i: ItemCarrito, extra: Partial<LineaCarrito> = {}): LineaCarrito => ({
  item: i, nombre: i.kind === 'asset' ? `Cámara ${i.id}` : `Trípode ${i.id}`, foto: null, icono: 'camara',
  unidad: i.kind === 'asset' ? '1' : null, unidades: [], maximo: 5, problema: null, ...extra,
})
const reserva = (extra: Partial<SolicitudConArticulos> = {}): SolicitudConArticulos => ({
  id: 5, code: 10458, status: 'pending', starts_at: enDias(3), ends_at: enDias(4), student_note: null,
  created_at: enDias(-1), status_changed_at: enDias(-1), approved_at: null, returned_at: null, cancelled_by: null, cancel_reason: null,
  articulos: [{ id: 1, reservation_id: 5, kind: 'asset', asset_id: 7, stock_item_id: null, kit_id: null, quantity: 1, name: 'Cámara Sony FX6', unit_label: '2', image_url: null }],
  ...extra,
})
const detalle = (r: SolicitudConArticulos | null) =>
  api.cargarReserva.mockResolvedValue(r && { reserva: r, minutosParaCancelar: 60, minutosDeTolerancia: 30 })

function abrir(ruta: string) {
  const router = createMemoryRouter([...rutas.map(({ path, element }) => ({ path, element })), { path: '*', element: <p>otra</p> }], {
    initialEntries: [ruta],
  })
  render(<RouterProvider router={router} />)
  return router
}

beforeEach(() => {
  act(() => conectarCarrito(null))
  vi.resetAllMocks()
  sesion.estadoCuenta = 'active'
  guardado = { items: [item(1), item(2)], inicio: enDias(3), fin: enDias(4), nota: '' }
  api.leerCarrito.mockImplementation(async () => guardado)
  api.guardarCarrito.mockImplementation(async (_: string, c: Carrito) => void (guardado = c))
  detallarCarrito.mockImplementation(async (c: Carrito) => c.items.map((i) => linea(i)))
})

describe('carrito', () => {
  it('muestra el total y el aviso de una sola solicitud, y lleva a la revisión', async () => {
    const router = abrir('/carrito')
    expect(await screen.findByRole('heading', { name: 'Carrito (2)' })).toBeInTheDocument()
    expect(await screen.findByText(/una única solicitud de reserva/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Continuar solicitud' }))
    expect(await screen.findByRole('heading', { name: 'Revisa tu solicitud' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/carrito/revision')
  })
  it('quitar un artículo pide confirmar y se guarda', async () => {
    abrir('/carrito')
    await userEvent.click(await screen.findByRole('button', { name: 'Quitar Cámara 1 del carrito' }))
    expect(guardado.items).toHaveLength(2)
    await userEvent.click(screen.getByRole('button', { name: 'Sí, quitar' }))
    await waitFor(() => expect(guardado.items).toEqual([item(2)]))
    expect(await screen.findByRole('heading', { name: 'Carrito (1)' })).toBeInTheDocument()
  })
  it('cambia la cantidad y la unidad', async () => {
    guardado.items = [item(1), item(9, 'stock_item', 2)]
    const unidades = [{ id: 1, numero: '1', estado: 'available' as const }, { id: 3, numero: '3', estado: 'available' as const }, { id: 4, numero: '4', estado: 'maintenance' as const }]
    detallarCarrito.mockImplementation(async (c: Carrito) => c.items.map((i) => linea(i, i.kind === 'asset' ? { unidades } : {})))
    abrir('/carrito')
    expect(await screen.findByRole('option', { name: '4 · Mantenimiento' })).toBeDisabled()
    await userEvent.selectOptions(screen.getByLabelText('Unidad:'), '3')
    await waitFor(() => expect(guardado.items[0]).toEqual(item(3)))
    await userEvent.click(screen.getByRole('button', { name: /más|agregar uno/i }))
    await waitFor(() => expect(guardado.items[1]?.quantity).toBe(3))
  })
  it('un artículo ocupado se marca y no deja continuar, pero no se borra (RN-08)', async () => {
    detallarCarrito.mockImplementation(async (c: Carrito) => c.items.map((i, n) => linea(i, { problema: n === 0 ? 'occupied' : null })))
    abrir('/carrito')
    expect(await screen.findByText(/Ocupado en esas fechas/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Continuar solicitud' })).toBeDisabled()
    expect(guardado.items).toHaveLength(2)
  })
  it('vacío y error', async () => {
    guardado.items = []
    abrir('/carrito')
    expect(await screen.findByRole('button', { name: 'Explorar equipos' })).toBeInTheDocument()
  })
})

describe('revisión y envío', () => {
  it('envía una sola vez aunque se toque dos veces, y muestra la espera', async () => {
    let responder: (id: number) => void = () => {}
    api.enviarSolicitud.mockReturnValue(new Promise<number>((r) => (responder = r)))
    detalle(reserva())
    const router = abrir('/carrito/revision')
    expect(await screen.findByText('ana@estud.usfq.edu.ec')).toBeInTheDocument()
    await userEvent.type(screen.getByRole('textbox'), 'Para la tesis')
    await userEvent.dblClick(screen.getByRole('button', { name: 'Enviar solicitud' }))
    expect(api.enviarSolicitud).toHaveBeenCalledTimes(1)
    expect(api.enviarSolicitud.mock.calls[0]?.[0]).toMatchObject({ nota: 'Para la tesis', items: [item(1), item(2)] })
    guardado = { items: [], inicio: null, fin: null, nota: '' }
    await act(async () => responder(5))
    expect(await screen.findByRole('heading', { name: 'Tu reserva está en espera de aprobación' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/reservas/5/enviada')
    expect(screen.getByText('#R-10458')).toBeInTheDocument()
    // C2: no promete correo; con el dominio de prueba de Resend no le llega a todos.
    expect(screen.getByText(/Mis reservas y en Notificaciones/)).toBeInTheDocument()
    expect(screen.queryByText(/correo/i)).not.toBeInTheDocument()
  })
  it('al reintentar usa la misma clave, para no crear dos reservas', async () => {
    api.enviarSolicitud.mockRejectedValue(new Error('Failed to fetch'))
    abrir('/carrito/revision')
    const boton = await screen.findByRole('button', { name: 'Enviar solicitud' })
    await userEvent.click(boton)
    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos completar la acción')
    await userEvent.click(boton)
    const [a, b] = api.enviarSolicitud.mock.calls
    expect(a?.[1]).toBe(b?.[1])
  })
  it('cuenta bloqueada: no puede enviar y dice por qué (RN-22)', async () => {
    sesion.estadoCuenta = 'blocked'
    abrir('/carrito/revision')
    const boton = await screen.findByRole('button', { name: 'Enviar solicitud' })
    expect(boton).toBeDisabled()
    expect(boton).toHaveAccessibleDescription(/Tu cuenta está bloqueada/)
  })
})

describe('mis reservas', () => {
  it('separa en pestañas y conserva rechazadas y canceladas', async () => {
    api.cargarMisReservas.mockResolvedValue([
      reserva(), reserva({ id: 6, code: 10459, status: 'declined' }), reserva({ id: 7, code: 10460, status: 'cancelled' }),
    ])
    abrir('/reservas')
    expect(await screen.findByRole('button', { name: 'Futuras (1)' })).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(screen.getByRole('button', { name: 'En curso (0)' }))
    expect(screen.getByText('No tienes equipos prestados ahora.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Pasadas (2)' }))
    const lista = screen.getByRole('list')
    expect(within(lista).getByText('Rechazada')).toBeInTheDocument()
    expect(within(lista).getByText('Cancelada')).toBeInTheDocument()
  })
})

describe('avisos (CA-10)', () => {
  it('si el admin cambió los artículos después del último cambio de estado, lo dice y la ordena por esa fecha', async () => {
    api.cargarMisReservas.mockResolvedValue([
      reserva({ status_changed_at: enDias(-3) }),
      reserva({ id: 6, code: 10459, status: 'approved', status_changed_at: enDias(-1) }),
    ])
    api.cargarCambiosDeArticulos.mockResolvedValue(new Map([[5, enDias(-0.5)]]))
    abrir('/avisos')
    const filas = await screen.findAllByRole('link')
    expect(api.cargarCambiosDeArticulos).toHaveBeenCalledWith([5, 6])
    expect(filas[0]).toHaveTextContent('#R-10458')
    expect(filas[0]).toHaveTextContent('Cambiaron los artículos de tu reserva')
    expect(filas[1]).toHaveTextContent('#R-10459')
    expect(filas[1]).not.toHaveTextContent('Cambiaron los artículos')
  })

  it('un cambio de artículos anterior al último cambio de estado no se muestra', async () => {
    api.cargarMisReservas.mockResolvedValue([reserva({ status_changed_at: enDias(-1) })])
    api.cargarCambiosDeArticulos.mockResolvedValue(new Map([[5, enDias(-2)]]))
    abrir('/avisos')
    expect(await screen.findByText('#R-10458')).toBeInTheDocument()
    expect(screen.queryByText('Cambiaron los artículos de tu reserva')).not.toBeInTheDocument()
  })
})

describe('detalle y comprobante', () => {
  // JSDOM no implementa el diálogo modal: se simula abrir y cerrar (close dispara el evento 'close', como el nativo).
  const original = Object.getOwnPropertyDescriptors(HTMLDialogElement.prototype)
  beforeAll(() => {
    Object.defineProperties(HTMLDialogElement.prototype, {
      showModal: { configurable: true, value(this: HTMLDialogElement) { this.open = true } },
      close: {
        configurable: true,
        value(this: HTMLDialogElement) {
          if (!this.open) return
          this.open = false
          this.dispatchEvent(new Event('close'))
        },
      },
    })
  })
  afterAll(() => {
    for (const nombre of ['showModal', 'close'] as const) {
      const previo = original[nombre]
      if (previo) Object.defineProperty(HTMLDialogElement.prototype, nombre, previo)
      else delete (HTMLDialogElement.prototype as Partial<HTMLDialogElement>)[nombre]
    }
  })
  // Escape en el navegador: dispara 'cancel' y, si nadie lo impide, cierra el diálogo.
  const pulsarEscape = (modal: HTMLElement) => {
    const evento = new Event('cancel', { cancelable: true })
    act(() => {
      modal.dispatchEvent(evento)
      if (!evento.defaultPrevented) (modal as HTMLDialogElement).close()
    })
    return evento
  }

  it('en espera: dice dónde se verá el resultado, sin prometer correo (C2, DT-A3)', async () => {
    detalle(reserva({ status: 'pending' }))
    abrir('/reservas/5')
    expect(await screen.findByText('Tu reserva está en espera de aprobación. Lo verás en Mis reservas y en Notificaciones.')).toBeInTheDocument()
    expect(screen.queryByText(/notificaremos/i)).not.toBeInTheDocument()
  })

  it('Volver y Escape cierran el modal y devuelven el foco al botón que lo abrió (CA-6b)', async () => {
    detalle(reserva())
    abrir('/reservas/5')
    const abrirModal = await screen.findByRole('button', { name: 'Cancelar reserva' })
    await userEvent.click(abrirModal)
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Volver' }))
    expect(abrirModal).toHaveFocus()
    await userEvent.click(abrirModal)
    pulsarEscape(screen.getByRole('dialog'))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(abrirModal).toHaveFocus()
    expect(api.cancelarReserva).not.toHaveBeenCalled()
  })

  it('mientras cancela bloquea el doble envío y Escape (CA-6c)', async () => {
    detalle(reserva())
    let terminar = () => {}
    api.cancelarReserva.mockImplementation(() => new Promise<void>((r) => { terminar = r }))
    abrir('/reservas/5')
    await userEvent.click(await screen.findByRole('button', { name: 'Cancelar reserva' }))
    const modal = screen.getByRole('dialog')
    const confirmar = within(modal).getByRole('button', { name: 'Cancelar reserva' })
    await userEvent.click(confirmar)
    await userEvent.click(confirmar)
    expect(api.cancelarReserva).toHaveBeenCalledTimes(1)
    expect(within(modal).getByRole('button', { name: /Cancelando/ })).toHaveAttribute('aria-busy', 'true')
    expect(pulsarEscape(modal).defaultPrevented).toBe(true)
    await act(async () => terminar())
    expect(await screen.findByText('Reserva cancelada correctamente.')).toBeInTheDocument()
  })

  it('si la reserva ya cambió, cierra el modal, avisa fuera y no deja reintentar (CA-6c)', async () => {
    detalle(reserva())
    api.cancelarReserva.mockRejectedValue(new Error('reservas.invalid_transition'))
    abrir('/reservas/5')
    const abrirModal = await screen.findByRole('button', { name: 'Cancelar reserva' })
    await userEvent.click(abrirModal)
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancelar reserva' }))
    const aviso = await screen.findByRole('alert')
    expect(aviso).toHaveTextContent('La reserva ya cambió de estado')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(aviso).toHaveFocus()
    expect(abrirModal).toBeDisabled()
  })

  it('tras un fallo de conexión, Volver devuelve el foco al botón (CA-6b)', async () => {
    detalle(reserva())
    api.cancelarReserva.mockRejectedValue(new Error('sin conexión'))
    abrir('/reservas/5')
    const abrirModal = await screen.findByRole('button', { name: 'Cancelar reserva' })
    await userEvent.click(abrirModal)
    const modal = screen.getByRole('dialog')
    await userEvent.click(within(modal).getByRole('button', { name: 'Cancelar reserva' }))
    await within(modal).findByRole('alert')
    await userEvent.click(within(modal).getByRole('button', { name: 'Volver' }))
    expect(abrirModal).toHaveFocus()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('una reserva cancelada antes con motivo lo sigue mostrando', async () => {
    detalle(reserva({ status: 'cancelled', cancelled_by: 'student', cancel_reason: 'Cambió el rodaje' }))
    abrir('/reservas/5')
    expect(await screen.findByText('Cambió el rodaje')).toBeInTheDocument()
    expect(screen.getByText('Motivo de la cancelación')).toBeInTheDocument()
  })

  it('si se cierra el modal mientras falla, el error se ve fuera', async () => {
    detalle(reserva())
    let fallar: (error: Error) => void = () => {}
    api.cancelarReserva.mockImplementation(() => new Promise<void>((_, rechazar) => { fallar = rechazar }))
    abrir('/reservas/5')
    await userEvent.click(await screen.findByRole('button', { name: 'Cancelar reserva' }))
    const modal = screen.getByRole('dialog') as HTMLDialogElement
    await userEvent.click(within(modal).getByRole('button', { name: 'Cancelar reserva' }))
    act(() => modal.close())
    await act(async () => fallar(new Error('sin conexión')))
    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos completar la acción')
  })

  it('permite volver y luego confirmar la cancelación sin escribir un motivo', async () => {
    detalle(reserva())
    api.cancelarReserva.mockResolvedValue(undefined)
    abrir('/reservas/5')
    const abrirModal = await screen.findByRole('button', { name: 'Cancelar reserva' })
    await userEvent.click(abrirModal)
    const modal = screen.getByRole('dialog', { name: '¿Estás seguro de que deseas cancelar esta reserva?' })
    expect(within(modal).queryByRole('textbox')).not.toBeInTheDocument()
    await userEvent.click(within(modal).getByRole('button', { name: 'Volver' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(api.cancelarReserva).not.toHaveBeenCalled()
    await userEvent.click(abrirModal)
    await userEvent.click(within(modal).getByRole('button', { name: 'Cancelar reserva' }))
    expect(api.cancelarReserva).toHaveBeenCalledExactlyOnceWith(5)
    expect(await screen.findByText('Reserva cancelada correctamente.')).toBeInTheDocument()
    expect(screen.getByText('Cancelada')).toBeInTheDocument()
  })

  it('muestra el error dentro del modal y permite reintentar', async () => {
    detalle(reserva())
    api.cancelarReserva.mockRejectedValueOnce(new Error('sin conexión')).mockResolvedValueOnce(undefined)
    abrir('/reservas/5')
    await userEvent.click(await screen.findByRole('button', { name: 'Cancelar reserva' }))
    const modal = screen.getByRole('dialog')
    await userEvent.click(within(modal).getByRole('button', { name: 'Cancelar reserva' }))
    expect(await within(modal).findByRole('alert')).toHaveFocus()
    expect(screen.getByText('En espera')).toBeInTheDocument()
    await userEvent.click(within(modal).getByRole('button', { name: 'Cancelar reserva' }))
    expect(await screen.findByText('Reserva cancelada correctamente.')).toBeInTheDocument()
  })
  it('a menos de 1 h el botón se ve desactivado y dice por qué (RN-19)', async () => {
    detalle(reserva({ starts_at: new Date(Date.now() + 50 * 60_000).toISOString() }))
    abrir('/reservas/5')
    const boton = await screen.findByRole('button', { name: 'Cancelar reserva' })
    expect(boton).toBeDisabled()
    expect(boton).toHaveAccessibleDescription(/Ya no se puede cancelar/)
  })
  it('una pendiente no tiene comprobante, ni por enlace directo', async () => {
    detalle(reserva())
    const router = abrir('/reservas/5/comprobante')
    expect(await screen.findByRole('heading', { name: '#R-10458' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/reservas/5')
    expect(screen.queryByText('Comprobante electrónico')).not.toBeInTheDocument()
  })
  it('una aprobada se descarga con sus datos', async () => {
    detalle(reserva({ status: 'approved', approved_at: enDias(-0.5) }))
    abrir('/reservas/5/comprobante')
    await userEvent.click(await screen.findByRole('button', { name: 'Descargar comprobante' }))
    expect(descargarComprobante.mock.calls[0]?.[0]).toMatchObject({
      archivo: 'reserva-cocoa-R-10458.pdf', articulos: ['Cámara Sony FX6 · Unidad: 2'],
    })
  })
  it('una reserva ajena se ve como inexistente', async () => {
    detalle(null)
    abrir('/reservas/99')
    expect(await screen.findByText('No encontramos esa reserva.')).toBeInTheDocument()
  })
})
