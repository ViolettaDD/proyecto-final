import { describe, expect, it } from 'vitest'
import { resolverPerfil, type FilaPerfil } from '../../../src/app/AuthProvider'
import { fechaEnGuayaquil } from '../../../src/lib/fechas'

const ahora = fechaEnGuayaquil(2026, 12, 1, 12, 0)
const fila: FilaPerfil = {
  email: 'ana@usfq.edu.ec',
  full_name: 'Ana Pérez',
  student_code: '00212345',
  semester: 5,
  phone: '099 123 4567',
  career: 'Cine',
  role: 'student',
  account_status: 'active',
  blocked_until: null,
  block_reason: null,
}

describe('resolverPerfil (spec 01 §6)', () => {
  it('el rol sale del JWT (app_metadata.role), igual que is_admin(); profiles.role es solo espejo', () => {
    const r = resolverPerfil({ app_metadata: { role: 'admin' } }, { tipo: 'fila', fila: { ...fila, role: 'student' } }, ahora)
    expect(r.rol).toBe('admin')
    const s = resolverPerfil({ app_metadata: {} }, { tipo: 'fila', fila: { ...fila, role: 'admin' } }, ahora)
    expect(s.rol).toBe('student')
  })

  it('nunca da admin por omisión ni con valores viejos', () => {
    expect(resolverPerfil({ app_metadata: { role: 'jefe' } }, { tipo: 'error' }, ahora).rol).toBe('student')
    expect(resolverPerfil({ app_metadata: { role: 'administrador' } }, { tipo: 'error' }, ahora).rol).toBe('student')
  })

  it('con fila: arma el perfil y el estado efectivo', () => {
    const r = resolverPerfil({ app_metadata: { role: 'student' } }, { tipo: 'fila', fila }, ahora)
    expect(r.estadoCuenta).toBe('active')
    expect(r.cerrarPor).toBeNull()
    expect(r.perfil).toEqual({
      nombre: 'Ana Pérez',
      correo: 'ana@usfq.edu.ec',
      codigoBanner: '00212345',
      semestre: 5,
      telefono: '099 123 4567',
      carrera: 'Cine',
      bloqueadoHasta: null,
      motivoBloqueo: null,
    })
  })

  it('RN-40: datos opcionales ausentes o con tipo raro → null', () => {
    const r = resolverPerfil({ app_metadata: {} }, { tipo: 'fila', fila: { ...fila, semester: '5', phone: '', career: null } }, ahora)
    expect(r.perfil).toMatchObject({ semestre: null, telefono: null, carrera: null })
  })

  it('bloqueo vigente → blocked con fecha; vencido → active (P-24: igual entra)', () => {
    const vigente = { ...fila, account_status: 'blocked', blocked_until: '2026-12-15T17:00:00Z', block_reason: 'damage' }
    const r = resolverPerfil({ app_metadata: {} }, { tipo: 'fila', fila: vigente }, ahora)
    expect(r.estadoCuenta).toBe('blocked')
    expect(r.perfil?.bloqueadoHasta).toBe('2026-12-15T17:00:00Z')
    expect(r.perfil?.motivoBloqueo).toBe('damage')
    expect(r.cerrarPor).toBeNull()
    const vencido = { ...vigente, blocked_until: '2026-11-30T17:00:00Z' }
    expect(resolverPerfil({ app_metadata: {} }, { tipo: 'fila', fila: vencido }, ahora).estadoCuenta).toBe('active')
  })

  it('dada de baja → hay que cerrar la sesión (RN-04)', () => {
    const r = resolverPerfil({ app_metadata: {} }, { tipo: 'fila', fila: { ...fila, account_status: 'deactivated' } }, ahora)
    expect(r.cerrarPor).toBe('baja')
  })

  it('sin fila en profiles → cerrar la sesión', () => {
    expect(resolverPerfil({ app_metadata: {} }, { tipo: 'sin-fila' }, ahora).cerrarPor).toBe('sin-perfil')
  })

  it('error al leer (red o tabla aún no creada) → no expulsa: rol del JWT y estado desconocido', () => {
    const r = resolverPerfil({ app_metadata: { role: 'admin' } }, { tipo: 'error' }, ahora)
    expect(r).toEqual({ rol: 'admin', estadoCuenta: null, perfil: null, cerrarPor: null })
  })
})
