import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import i18n from '../../../src/i18n'
import { PaginaEstudiantes } from '../../../src/features/acceso/PaginaEstudiantes'
import type { Estudiante, RepositorioEstudiantes } from '../../../src/features/acceso/estudiantes'

const ana: Estudiante = {
  id: 'u-ana',
  nombre: 'Ana Pérez',
  correo: 'ana@usfq.edu.ec',
  codigoBanner: '00212345',
  semestre: 5,
  telefono: null,
  carrera: 'Cine',
  estado: 'active',
  bloqueadoHasta: null,
  motivoBloqueo: null,
}
const luis: Estudiante = {
  id: 'u-luis',
  nombre: 'Luis Mora',
  correo: 'luis@usfq.edu.ec',
  codigoBanner: null,
  semestre: null,
  telefono: null,
  carrera: null,
  estado: 'blocked',
  bloqueadoHasta: '2026-12-15T22:00:00Z',
  motivoBloqueo: 'late_return',
}

function repoFalso(lista: Estudiante[] = [ana, luis], cambios: Partial<RepositorioEstudiantes> = {}) {
  return {
    listar: vi.fn<RepositorioEstudiantes['listar']>().mockResolvedValue(lista),
    darDeAlta: vi.fn<RepositorioEstudiantes['darDeAlta']>().mockResolvedValue({ correoEnviado: true }),
    reenviarAcceso: vi.fn<RepositorioEstudiantes['reenviarAcceso']>().mockResolvedValue(undefined),
    bloquear: vi.fn<RepositorioEstudiantes['bloquear']>().mockResolvedValue(undefined),
    desbloquear: vi.fn<RepositorioEstudiantes['desbloquear']>().mockResolvedValue(undefined),
    darDeBaja: vi.fn<RepositorioEstudiantes['darDeBaja']>().mockResolvedValue(undefined),
    ...cambios,
  }
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-01T17:00:00Z')) // mar 1 dic, 12:00 en Guayaquil
})
afterEach(async () => {
  vi.useRealTimers()
  await i18n.changeLanguage('es')
})

describe('Estudiantes (spec 01 §5 y §10)', () => {
  it('lista con etiquetas: Activa y Bloqueada con fecha', async () => {
    render(<PaginaEstudiantes repo={repoFalso()} />)
    expect(await screen.findByText('Ana Pérez')).toBeInTheDocument()
    const filaAna = screen.getByRole('listitem', { name: 'Ana Pérez' })
    expect(within(filaAna).getByText('Activa')).toBeInTheDocument()
    expect(within(filaAna).getByText(/Cine · Semestre 5/)).toBeInTheDocument()
    const filaLuis = screen.getByRole('listitem', { name: 'Luis Mora' })
    expect(within(filaLuis).getByText('Bloqueada hasta el mar 15 dic')).toBeInTheDocument()
  })

  it('CA-12: vacío con frase y botón', async () => {
    render(<PaginaEstudiantes repo={repoFalso([])} />)
    expect(await screen.findByText('Todavía no hay estudiantes.')).toBeInTheDocument()
  })

  it('CA-11: error al cargar → mensaje y Reintentar', async () => {
    const repo = repoFalso([], { listar: vi.fn().mockRejectedValueOnce(new TypeError('Failed to fetch')).mockResolvedValue([ana]) })
    render(<PaginaEstudiantes repo={repo} />)
    await userEvent.click(await screen.findByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByText('Ana Pérez')).toBeInTheDocument()
  })

  it('CA-5: alta feliz → llama con datos limpios, avisa y recarga', async () => {
    const repo = repoFalso()
    render(<PaginaEstudiantes repo={repo} />)
    await screen.findByText('Ana Pérez')
    await userEvent.type(screen.getByLabelText('Correo institucional'), ' Nuevo@USFQ.edu.ec')
    await userEvent.type(screen.getByLabelText('Nombre completo'), 'Nuevo Estudiante')
    await userEvent.type(screen.getByLabelText('Código Banner (opcional)'), '00299999')
    await userEvent.click(screen.getByRole('button', { name: 'Dar de alta' }))
    expect(repo.darDeAlta).toHaveBeenCalledWith({
      email: 'nuevo@usfq.edu.ec',
      full_name: 'Nuevo Estudiante',
      student_code: '00299999',
      semester: null,
      phone: null,
      career: null,
    })
    // CA-21: el estudiante recibe un enlace para crear su contraseña.
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Cuenta creada para nuevo@usfq.edu.ec. Le enviamos un correo con un enlace para crear su contraseña.',
    )
    expect(repo.listar).toHaveBeenCalledTimes(2)
  })

  it('CA-21: si el correo no salió, la cuenta queda creada y se ofrece "Reenviar acceso"', async () => {
    const repo = repoFalso([ana], { darDeAlta: vi.fn().mockResolvedValue({ correoEnviado: false }) })
    render(<PaginaEstudiantes repo={repo} />)
    await screen.findByText('Ana Pérez')
    await userEvent.type(screen.getByLabelText('Correo institucional'), 'nuevo@usfq.edu.ec')
    await userEvent.type(screen.getByLabelText('Nombre completo'), 'Nuevo Estudiante')
    await userEvent.click(screen.getByRole('button', { name: 'Dar de alta' }))
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Cuenta creada para nuevo@usfq.edu.ec, pero no pudimos enviar el correo. Usa «Reenviar acceso» en su fila.',
    )
  })

  it('CA-22: "Reenviar acceso" en una cuenta activa manda el enlace y lo avisa en la fila', async () => {
    const repo = repoFalso()
    render(<PaginaEstudiantes repo={repo} />)
    const filaAna = await screen.findByRole('listitem', { name: 'Ana Pérez' })
    await userEvent.click(within(filaAna).getByRole('button', { name: 'Reenviar acceso' }))
    expect(repo.reenviarAcceso).toHaveBeenCalledWith('u-ana')
    expect(await within(filaAna).findByRole('status')).toHaveTextContent('Enviamos un enlace a ana@usfq.edu.ec.')
  })

  it('CA-22: también en una cuenta bloqueada (el bloqueo no impide entrar)', async () => {
    const repo = repoFalso()
    render(<PaginaEstudiantes repo={repo} />)
    const filaLuis = await screen.findByRole('listitem', { name: 'Luis Mora' })
    await userEvent.click(within(filaLuis).getByRole('button', { name: 'Reenviar acceso' }))
    expect(repo.reenviarAcceso).toHaveBeenCalledWith('u-luis')
  })

  it('CA-22: si Supabase frena el envío (429), pide esperar unos minutos', async () => {
    const repo = repoFalso([ana], { reenviarAcceso: vi.fn().mockRejectedValue('too_many') })
    render(<PaginaEstudiantes repo={repo} />)
    const filaAna = await screen.findByRole('listitem', { name: 'Ana Pérez' })
    await userEvent.click(within(filaAna).getByRole('button', { name: 'Reenviar acceso' }))
    expect(await within(filaAna).findByRole('alert')).toHaveTextContent(
      'Se mandaron varios correos seguidos. Espera unos minutos e inténtalo otra vez.',
    )
  })

  it('CA-19: alta con semestre, teléfono y carrera [PROVISIONAL P-45]', async () => {
    const repo = repoFalso()
    render(<PaginaEstudiantes repo={repo} />)
    await screen.findByText('Ana Pérez')
    await userEvent.type(screen.getByLabelText('Correo institucional'), 'nuevo@usfq.edu.ec')
    await userEvent.type(screen.getByLabelText('Nombre completo'), 'Nuevo')
    await userEvent.type(screen.getByLabelText('Semestre (opcional)'), '3')
    await userEvent.type(screen.getByLabelText('Teléfono (opcional)'), ' 099  123 4567 ')
    await userEvent.type(screen.getByLabelText('Carrera (opcional)'), ' Periodismo ')
    await userEvent.click(screen.getByRole('button', { name: 'Dar de alta' }))
    expect(repo.darDeAlta).toHaveBeenCalledWith({
      email: 'nuevo@usfq.edu.ec',
      full_name: 'Nuevo',
      student_code: null,
      semester: 3,
      phone: '099 123 4567',
      career: 'Periodismo',
    })
  })

  it('CA-19: semestre fuera de rango o teléfono raro → mensaje en el campo y no llama', async () => {
    const repo = repoFalso([ana])
    render(<PaginaEstudiantes repo={repo} />)
    await screen.findByText('Ana Pérez')
    await userEvent.type(screen.getByLabelText('Correo institucional'), 'nuevo@usfq.edu.ec')
    await userEvent.type(screen.getByLabelText('Nombre completo'), 'Nuevo')
    await userEvent.type(screen.getByLabelText('Semestre (opcional)'), '13')
    await userEvent.type(screen.getByLabelText('Teléfono (opcional)'), '099-12')
    await userEvent.click(screen.getByRole('button', { name: 'Dar de alta' }))
    expect(screen.getByText('Escribe un semestre del 1 al 12.')).toBeInTheDocument()
    expect(screen.getByText('Escribe un teléfono de 7 a 15 dígitos.')).toBeInTheDocument()
    expect(repo.darDeAlta).not.toHaveBeenCalled()
  })

  it('CA-5: correo repetido → "Ese correo ya tiene una cuenta."', async () => {
    const repo = repoFalso([ana], { darDeAlta: vi.fn().mockRejectedValue('already_exists') })
    render(<PaginaEstudiantes repo={repo} />)
    await screen.findByText('Ana Pérez')
    await userEvent.type(screen.getByLabelText('Correo institucional'), 'ana@usfq.edu.ec')
    await userEvent.type(screen.getByLabelText('Nombre completo'), 'Ana')
    await userEvent.click(screen.getByRole('button', { name: 'Dar de alta' }))
    expect(await screen.findByText('Ese correo ya tiene una cuenta.')).toBeInTheDocument()
  })

  it('CA-5: dominio no institucional o sin nombre → no llama', async () => {
    const repo = repoFalso([ana])
    render(<PaginaEstudiantes repo={repo} />)
    await screen.findByText('Ana Pérez')
    await userEvent.type(screen.getByLabelText('Correo institucional'), 'ana@gmail.com')
    await userEvent.click(screen.getByRole('button', { name: 'Dar de alta' }))
    expect(screen.getByText('Usa un correo de la USFQ.')).toBeInTheDocument()
    expect(screen.getByText('Escribe el nombre.')).toBeInTheDocument()
    expect(repo.darDeAlta).not.toHaveBeenCalled()
  })

  it('CA-6: bloquear pide motivo, muestra la fecha final y confirma', async () => {
    const repo = repoFalso()
    render(<PaginaEstudiantes repo={repo} />)
    const filaAna = await screen.findByRole('listitem', { name: 'Ana Pérez' })
    await userEvent.click(within(filaAna).getByRole('button', { name: 'Bloquear' }))
    expect(within(filaAna).getByText('Quedará bloqueada hasta el mar 15 dic.')).toBeInTheDocument()
    const confirmar = within(filaAna).getByRole('button', { name: 'Confirmar bloqueo' })
    expect(confirmar).toBeDisabled()
    await userEvent.click(within(filaAna).getByLabelText('Daño en un equipo'))
    await userEvent.click(confirmar)
    expect(repo.bloquear).toHaveBeenCalledWith('u-ana', 'damage')
    expect(repo.listar).toHaveBeenCalledTimes(2)
  })

  it('bloquear → desbloquear deja la fila limpia, sin la confirmación abierta (revisor)', async () => {
    const anaBloqueada: Estudiante = { ...ana, estado: 'blocked', bloqueadoHasta: '2026-12-15T22:00:00Z', motivoBloqueo: 'damage' }
    const repo = repoFalso([ana], {
      listar: vi.fn().mockResolvedValueOnce([ana]).mockResolvedValueOnce([anaBloqueada]).mockResolvedValue([ana]),
    })
    render(<PaginaEstudiantes repo={repo} />)
    let fila = await screen.findByRole('listitem', { name: 'Ana Pérez' })
    await userEvent.click(within(fila).getByRole('button', { name: 'Bloquear' }))
    await userEvent.click(within(fila).getByLabelText('Daño en un equipo'))
    await userEvent.click(within(fila).getByRole('button', { name: 'Confirmar bloqueo' }))
    fila = await screen.findByRole('listitem', { name: 'Ana Pérez' })
    await userEvent.click(await within(fila).findByRole('button', { name: 'Desbloquear' }))
    fila = await screen.findByRole('listitem', { name: 'Ana Pérez' })
    expect(await within(fila).findByRole('button', { name: 'Bloquear' })).toBeInTheDocument()
    expect(within(fila).queryByRole('button', { name: 'Confirmar bloqueo' })).not.toBeInTheDocument()
    expect(within(fila).queryByRole('radio')).not.toBeInTheDocument()
  })

  it('código Banner con caracteres raros → mensaje en el campo y no llama', async () => {
    const repo = repoFalso([ana])
    render(<PaginaEstudiantes repo={repo} />)
    await screen.findByText('Ana Pérez')
    await userEvent.type(screen.getByLabelText('Correo institucional'), 'nuevo@usfq.edu.ec')
    await userEvent.type(screen.getByLabelText('Nombre completo'), 'Nuevo')
    await userEvent.type(screen.getByLabelText('Código Banner (opcional)'), '00 123;')
    await userEvent.click(screen.getByRole('button', { name: 'Dar de alta' }))
    expect(screen.getByText('Usa solo letras, números y guiones (máximo 20).')).toBeInTheDocument()
    expect(repo.darDeAlta).not.toHaveBeenCalled()
  })

  it('desbloquear', async () => {
    const repo = repoFalso()
    render(<PaginaEstudiantes repo={repo} />)
    const filaLuis = await screen.findByRole('listitem', { name: 'Luis Mora' })
    await userEvent.click(within(filaLuis).getByRole('button', { name: 'Desbloquear' }))
    expect(repo.desbloquear).toHaveBeenCalledWith('u-luis')
  })

  it('error al bloquear → mensaje sin códigos técnicos', async () => {
    const repo = repoFalso([ana], { bloquear: vi.fn().mockRejectedValue({ message: 'acceso.not_allowed' }) })
    render(<PaginaEstudiantes repo={repo} />)
    const filaAna = await screen.findByRole('listitem', { name: 'Ana Pérez' })
    await userEvent.click(within(filaAna).getByRole('button', { name: 'Bloquear' }))
    await userEvent.click(within(filaAna).getByLabelText('Devolución atrasada'))
    await userEvent.click(within(filaAna).getByRole('button', { name: 'Confirmar bloqueo' }))
    expect(await screen.findByText('No tienes permiso para hacer esto.')).toBeInTheDocument()
  })

  it('CA-20: dar de baja pide confirmación con el nombre y recarga', async () => {
    const repo = repoFalso()
    render(<PaginaEstudiantes repo={repo} />)
    const filaLuis = await screen.findByRole('listitem', { name: 'Luis Mora' })
    await userEvent.click(within(filaLuis).getByRole('button', { name: 'Dar de baja' }))
    expect(within(filaLuis).getByText('¿Dar de baja a Luis Mora? Ya no podrá entrar.')).toBeInTheDocument()
    expect(repo.darDeBaja).not.toHaveBeenCalled()
    await userEvent.click(within(filaLuis).getByRole('button', { name: 'Sí, dar de baja' }))
    expect(repo.darDeBaja).toHaveBeenCalledWith('u-luis')
    expect(repo.listar).toHaveBeenCalledTimes(2)
  })

  it('dar de baja se puede cancelar', async () => {
    const repo = repoFalso()
    render(<PaginaEstudiantes repo={repo} />)
    const filaAna = await screen.findByRole('listitem', { name: 'Ana Pérez' })
    await userEvent.click(within(filaAna).getByRole('button', { name: 'Dar de baja' }))
    await userEvent.click(within(filaAna).getByRole('button', { name: 'Cancelar' }))
    expect(within(filaAna).queryByText(/Ya no podrá entrar/)).not.toBeInTheDocument()
    expect(repo.darDeBaja).not.toHaveBeenCalled()
  })

  it('una cuenta dada de baja muestra la etiqueta y ninguna acción', async () => {
    const baja: Estudiante = { ...ana, id: 'u-baja', nombre: 'Rosa Vela', estado: 'deactivated' }
    render(<PaginaEstudiantes repo={repoFalso([baja])} />)
    const fila = await screen.findByRole('listitem', { name: 'Rosa Vela' })
    expect(within(fila).getByText('Dada de baja')).toBeInTheDocument()
    expect(within(fila).queryByRole('button')).not.toBeInTheDocument()
  })

  it('error al dar de baja → mensaje sin códigos técnicos', async () => {
    const repo = repoFalso([ana], { darDeBaja: vi.fn().mockRejectedValue('not_found') })
    render(<PaginaEstudiantes repo={repo} />)
    const filaAna = await screen.findByRole('listitem', { name: 'Ana Pérez' })
    await userEvent.click(within(filaAna).getByRole('button', { name: 'Dar de baja' }))
    await userEvent.click(within(filaAna).getByRole('button', { name: 'Sí, dar de baja' }))
    expect(await screen.findByText('No encontramos esa cuenta. Actualiza la lista.')).toBeInTheDocument()
  })

  it('CA-13: en inglés', async () => {
    await i18n.changeLanguage('en')
    render(<PaginaEstudiantes repo={repoFalso()} />)
    expect(await screen.findByRole('heading', { name: 'Students', level: 1 })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add student' })).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Resend access' })).toHaveLength(2)
    expect(screen.getByText('Blocked until Tue, Dec 15')).toBeInTheDocument()
    expect(document.body.textContent).not.toMatch(/Estudiantes|Bloquear|Dar de alta|Correo/)
  })
})
