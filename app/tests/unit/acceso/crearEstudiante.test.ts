import { describe, expect, it, vi } from 'vitest'
import {
  crearDependenciasHttp,
  crearManejador,
  validarAlta,
  validarBaja,
  type Dependencias,
} from '../../../../supabase/functions/crear-estudiante/index.ts'

const dominios = ['usfq.edu.ec', 'estud.usfq.edu.ec']

function deps(cambios: Partial<Dependencias> = {}): Dependencias {
  return {
    dominios,
    quienLlama: vi.fn().mockResolvedValue({ id: 'admin-1', rol: 'admin' }),
    crearUsuario: vi.fn().mockResolvedValue({ id: 'nuevo-1' }),
    guardarPerfil: vi.fn().mockResolvedValue(true),
    borrarUsuario: vi.fn().mockResolvedValue(undefined),
    perfilDe: vi.fn().mockResolvedValue({ role: 'student', email: 'ana@usfq.edu.ec', account_status: 'active' }),
    enviarEnlace: vi.fn().mockResolvedValue('ok'),
    darDeBaja: vi.fn().mockResolvedValue(true),
    ...cambios,
  }
}

function pedir(cuerpo: unknown, { auth = 'Bearer x', metodo = 'POST' } = {}) {
  return new Request('https://f.local/crear-estudiante', {
    method: metodo,
    headers: { 'content-type': 'application/json', ...(auth ? { authorization: auth } : {}) },
    body: metodo === 'POST' ? JSON.stringify(cuerpo) : undefined,
  })
}

const alta = { action: 'create', email: ' Ana@USFQ.edu.ec ', full_name: ' Ana Pérez ', student_code: ' 00212345 ' }

describe('validarAlta (RN-01, P-30)', () => {
  it('normaliza correo, nombre y código', () => {
    expect(validarAlta(alta, dominios)).toEqual({
      ok: true,
      datos: { email: 'ana@usfq.edu.ec', full_name: 'Ana Pérez', student_code: '00212345', semester: null, phone: null, career: null },
    })
  })
  it('RN-40: semestre, teléfono y carrera opcionales y normalizados [PROVISIONAL P-45]', () => {
    const r = validarAlta({ ...alta, semester: '5', phone: ' +593  99 123 4567 ', career: ' Cine ' }, dominios)
    expect(r.ok && r.datos).toMatchObject({ semester: 5, phone: '+593 99 123 4567', career: 'Cine' })
    const n = validarAlta({ ...alta, semester: 7, phone: '', career: '  ' }, dominios)
    expect(n.ok && n.datos).toMatchObject({ semester: 7, phone: null, career: null })
  })
  it('RN-40: rechaza semestre fuera de 1 a 12, teléfono raro y carrera larga', () => {
    expect(validarAlta({ ...alta, semester: 13 }, dominios)).toEqual({ ok: false, error: 'invalid_semester' })
    expect(validarAlta({ ...alta, semester: '2.5' }, dominios)).toEqual({ ok: false, error: 'invalid_semester' })
    expect(validarAlta({ ...alta, phone: '099-123' }, dominios)).toEqual({ ok: false, error: 'invalid_phone' })
    expect(validarAlta({ ...alta, phone: '123456' }, dominios)).toEqual({ ok: false, error: 'invalid_phone' })
    expect(validarAlta({ ...alta, career: 'x'.repeat(81) }, dominios)).toEqual({ ok: false, error: 'invalid_career' })
  })
  it('código Banner opcional', () => {
    const r = validarAlta({ ...alta, student_code: '' }, dominios)
    expect(r.ok && r.datos.student_code).toBeNull()
  })
  it('rechaza dominio no institucional, nombre vacío y código raro', () => {
    expect(validarAlta({ ...alta, email: 'ana@gmail.com' }, dominios)).toEqual({ ok: false, error: 'invalid_domain' })
    expect(validarAlta({ ...alta, full_name: '  ' }, dominios)).toEqual({ ok: false, error: 'invalid_name' })
    expect(validarAlta({ ...alta, student_code: 'ab cd;' }, dominios)).toEqual({ ok: false, error: 'invalid_code' })
    expect(validarAlta(null, dominios)).toEqual({ ok: false, error: 'invalid_body' })
  })
})

describe('crear-estudiante (spec 01 §5)', () => {
  it('201: crea el usuario como student y guarda perfil y correo autorizado', async () => {
    const d = deps()
    const r = await crearManejador(d)(pedir(alta))
    expect(r.status).toBe(201)
    expect(await r.json()).toEqual({ id: 'nuevo-1', email_sent: true })
    expect(d.crearUsuario).toHaveBeenCalledWith('ana@usfq.edu.ec', 'Ana Pérez')
    expect(d.guardarPerfil).toHaveBeenCalledWith({
      id: 'nuevo-1',
      email: 'ana@usfq.edu.ec',
      full_name: 'Ana Pérez',
      student_code: '00212345',
      semester: null,
      phone: null,
      career: null,
      creadoPor: 'admin-1',
    })
    // CA-21: le llega el enlace para crear su contraseña.
    expect(d.enviarEnlace).toHaveBeenCalledWith('ana@usfq.edu.ec')
  })

  it('CA-21: si el correo no sale, la cuenta queda creada igual y se avisa con email_sent: false', async () => {
    for (const enviarEnlace of [vi.fn().mockResolvedValue('error'), vi.fn().mockResolvedValue('too_many'), vi.fn().mockRejectedValue(new Error('red'))]) {
      const d = deps({ enviarEnlace })
      const r = await crearManejador(d)(pedir(alta))
      expect(r.status).toBe(201)
      expect(await r.json()).toEqual({ id: 'nuevo-1', email_sent: false })
      expect(d.borrarUsuario).not.toHaveBeenCalled()
    }
  })

  it('si falla el perfil no se manda el correo', async () => {
    const d = deps({ guardarPerfil: vi.fn().mockResolvedValue(false) })
    await crearManejador(d)(pedir(alta))
    expect(d.enviarEnlace).not.toHaveBeenCalled()
  })

  it('403 si quien llama no es admin (o no hay token)', async () => {
    const d = deps({ quienLlama: vi.fn().mockResolvedValue({ id: 'e-1', rol: 'student' }) })
    expect((await crearManejador(d)(pedir(alta))).status).toBe(403)
    expect(d.crearUsuario).not.toHaveBeenCalled()
    const sinToken = await crearManejador(deps())(pedir(alta, { auth: '' }))
    expect(sinToken.status).toBe(403)
    expect(await sinToken.json()).toEqual({ error: 'not_admin' })
  })

  it('400 con dominio inválido, sin crear nada', async () => {
    const d = deps()
    const r = await crearManejador(d)(pedir({ ...alta, email: 'ana@gmail.com' }))
    expect(r.status).toBe(400)
    expect(await r.json()).toEqual({ error: 'invalid_domain' })
    expect(d.crearUsuario).not.toHaveBeenCalled()
  })

  it('400 con una acción que no existe', async () => {
    const r = await crearManejador(deps())(pedir({ ...alta, action: 'borrar' }))
    expect(r.status).toBe(400)
    expect(await r.json()).toEqual({ error: 'unsupported_action' })
  })

  it('409 si el correo ya tiene cuenta', async () => {
    const d = deps({ crearUsuario: vi.fn().mockResolvedValue({ error: 'already_exists' }) })
    const r = await crearManejador(d)(pedir(alta))
    expect(r.status).toBe(409)
    expect(await r.json()).toEqual({ error: 'already_exists' })
  })

  it('500 y deshace el usuario si no se pudo guardar el perfil', async () => {
    const d = deps({ guardarPerfil: vi.fn().mockResolvedValue(false) })
    const r = await crearManejador(d)(pedir(alta))
    expect(r.status).toBe(500)
    expect(d.borrarUsuario).toHaveBeenCalledWith('nuevo-1')
  })

  it('CORS: OPTIONS responde y solo se acepta POST', async () => {
    const opciones = await crearManejador(deps())(new Request('https://f.local', { method: 'OPTIONS' }))
    expect(opciones.status).toBe(204)
    expect(opciones.headers.get('access-control-allow-headers')).toMatch(/authorization/i)
    expect((await crearManejador(deps())(pedir(null, { metodo: 'GET' }))).status).toBe(405)
  })
})

const ID = '3f2b6c1e-8a4d-4f7e-9b1a-2c3d4e5f6a7b'
const baja = { action: 'deactivate', user_id: ID }

describe('validarBaja', () => {
  it('acepta un uuid', () => {
    expect(validarBaja(baja)).toEqual({ ok: true, id: ID })
  })
  it('rechaza lo que no es uuid', () => {
    expect(validarBaja({ action: 'deactivate', user_id: 'x' })).toEqual({ ok: false, error: 'invalid_body' })
    expect(validarBaja({ action: 'deactivate' })).toEqual({ ok: false, error: 'invalid_body' })
  })
})

describe('crear-estudiante: baja con ban (spec 01 §5, RN-04, CA-20)', () => {
  it('200: da de baja a un estudiante', async () => {
    const d = deps()
    const r = await crearManejador(d)(pedir(baja))
    expect(r.status).toBe(200)
    expect(await r.json()).toEqual({ id: ID })
    expect(d.perfilDe).toHaveBeenCalledWith(ID)
    expect(d.darDeBaja).toHaveBeenCalledWith(ID)
  })
  it('403 si no es admin', async () => {
    const d = deps({ quienLlama: vi.fn().mockResolvedValue({ id: 'e-1', rol: 'student' }) })
    expect((await crearManejador(d)(pedir(baja))).status).toBe(403)
    expect(d.darDeBaja).not.toHaveBeenCalled()
  })
  it('400 con un user_id inválido', async () => {
    const r = await crearManejador(deps())(pedir({ action: 'deactivate', user_id: '1' }))
    expect(r.status).toBe(400)
    expect(await r.json()).toEqual({ error: 'invalid_body' })
  })
  it('404 si no existe o si es un admin (nunca se da de baja a un admin)', async () => {
    for (const perfil of [null, { role: 'admin', email: 'jefe@usfq.edu.ec', account_status: 'active' }]) {
      const d = deps({ perfilDe: vi.fn().mockResolvedValue(perfil) })
      const r = await crearManejador(d)(pedir(baja))
      expect(r.status).toBe(404)
      expect(await r.json()).toEqual({ error: 'not_found' })
      expect(d.darDeBaja).not.toHaveBeenCalled()
    }
  })
  it('500 si falla una parte (se puede reintentar)', async () => {
    const d = deps({ darDeBaja: vi.fn().mockResolvedValue(false) })
    expect((await crearManejador(d)(pedir(baja))).status).toBe(500)
    const e = deps({ perfilDe: vi.fn().mockRejectedValue(new Error('red')) })
    expect((await crearManejador(e)(pedir(baja))).status).toBe(500)
  })
})

describe('crear-estudiante: reenviar el acceso (spec 01 §5, CA-22)', () => {
  const reenvio = { action: 'send_access', user_id: ID }
  it('200: manda el enlace al correo del perfil (no al que mande el navegador)', async () => {
    const d = deps()
    const r = await crearManejador(d)(pedir({ ...reenvio, email: 'otro@usfq.edu.ec' }))
    expect(r.status).toBe(200)
    expect(await r.json()).toEqual({ sent: true })
    expect(d.perfilDe).toHaveBeenCalledWith(ID)
    expect(d.enviarEnlace).toHaveBeenCalledWith('ana@usfq.edu.ec')
  })
  it('también a una cuenta bloqueada (el bloqueo no impide entrar, solo reservar)', async () => {
    const d = deps({ perfilDe: vi.fn().mockResolvedValue({ role: 'student', email: 'b@usfq.edu.ec', account_status: 'blocked' }) })
    expect((await crearManejador(d)(pedir(reenvio))).status).toBe(200)
  })
  it('403 si no es admin', async () => {
    const d = deps({ quienLlama: vi.fn().mockResolvedValue({ id: 'e-1', rol: 'student' }) })
    expect((await crearManejador(d)(pedir(reenvio))).status).toBe(403)
    expect(d.enviarEnlace).not.toHaveBeenCalled()
  })
  it('400 con un user_id inválido', async () => {
    const r = await crearManejador(deps())(pedir({ action: 'send_access', user_id: 'x' }))
    expect(r.status).toBe(400)
  })
  it('404 si no existe, si es admin o si está dada de baja', async () => {
    for (const perfil of [
      null,
      { role: 'admin', email: 'jefe@usfq.edu.ec', account_status: 'active' },
      { role: 'student', email: 'ana@usfq.edu.ec', account_status: 'deactivated' },
    ]) {
      const d = deps({ perfilDe: vi.fn().mockResolvedValue(perfil) })
      const r = await crearManejador(d)(pedir(reenvio))
      expect(r.status).toBe(404)
      expect(d.enviarEnlace).not.toHaveBeenCalled()
    }
  })
  it('429 too_many si ya se mandó hace menos de un minuto', async () => {
    const r = await crearManejador(deps({ enviarEnlace: vi.fn().mockResolvedValue('too_many') }))(pedir(reenvio))
    expect(r.status).toBe(429)
    expect(await r.json()).toEqual({ error: 'too_many' })
  })
  it('500 si falla el envío o la lectura del perfil', async () => {
    expect((await crearManejador(deps({ enviarEnlace: vi.fn().mockResolvedValue('error') }))(pedir(reenvio))).status).toBe(500)
    expect((await crearManejador(deps({ perfilDe: vi.fn().mockRejectedValue(new Error('red')) }))(pedir(reenvio))).status).toBe(500)
  })
})

// Capa HTTP real de la función (sin supabase-js: el editor del panel no empaqueta imports dinámicos).
describe('crearDependenciasHttp (Auth Admin + REST con fetch)', () => {
  const url = 'https://ref.supabase.co'
  type Llamada = { url: string; init: RequestInit }
  function fetchFalso(respuestas: Array<{ status: number; body?: unknown }>) {
    const llamadas: Llamada[] = []
    const f = vi.fn(async (u: string | URL | Request, init?: RequestInit) => {
      llamadas.push({ url: String(u), init: init ?? {} })
      const r = respuestas.shift() ?? { status: 200, body: {} }
      return new Response(r.body === undefined ? null : JSON.stringify(r.body), { status: r.status })
    })
    return { f: f as unknown as typeof fetch, llamadas }
  }
  const cabecera = (l: Llamada, k: string) => new Headers(l.init.headers).get(k)

  it('quienLlama: GET /auth/v1/user con el JWT de quien llama y la anon key', async () => {
    const { f, llamadas } = fetchFalso([{ status: 200, body: { id: 'a-1', app_metadata: { role: 'admin' } } }])
    const d = crearDependenciasHttp({ url, anon: 'ANON', service: 'SRV', fetch: f, dominios: [] })
    expect(await d.quienLlama('Bearer jwt-x')).toEqual({ id: 'a-1', rol: 'admin' })
    expect(llamadas[0]?.url).toBe(`${url}/auth/v1/user`)
    expect(cabecera(llamadas[0]!, 'authorization')).toBe('Bearer jwt-x')
    expect(cabecera(llamadas[0]!, 'apikey')).toBe('ANON')
  })

  it('quienLlama: token inválido → null', async () => {
    const { f } = fetchFalso([{ status: 401, body: { msg: 'invalid JWT' } }])
    const d = crearDependenciasHttp({ url, anon: 'ANON', service: 'SRV', fetch: f, dominios: [] })
    expect(await d.quienLlama('Bearer malo')).toBeNull()
  })

  it('crearUsuario: POST /auth/v1/admin/users con la service key, confirmado y rol student', async () => {
    const { f, llamadas } = fetchFalso([{ status: 200, body: { id: 'n-1' } }])
    const d = crearDependenciasHttp({ url, anon: 'ANON', service: 'SRV', fetch: f, dominios: [] })
    expect(await d.crearUsuario('ana@usfq.edu.ec', 'Ana')).toEqual({ id: 'n-1' })
    const l = llamadas[0]!
    expect(l.url).toBe(`${url}/auth/v1/admin/users`)
    expect(l.init.method).toBe('POST')
    expect(cabecera(l, 'apikey')).toBe('SRV')
    expect(cabecera(l, 'authorization')).toBe('Bearer SRV')
    expect(JSON.parse(String(l.init.body))).toEqual({
      email: 'ana@usfq.edu.ec',
      email_confirm: true,
      app_metadata: { role: 'student' },
      user_metadata: { full_name: 'Ana' },
    })
  })

  it('crearUsuario: correo ya registrado → already_exists; otro error → internal', async () => {
    const ya = fetchFalso([{ status: 422, body: { error_code: 'email_exists', msg: 'already registered' } }])
    expect(
      await crearDependenciasHttp({ url, anon: 'A', service: 'S', fetch: ya.f, dominios: [] }).crearUsuario('a@b', 'A'),
    ).toEqual({ error: 'already_exists' })
    const otro = fetchFalso([{ status: 500, body: { msg: 'boom' } }])
    expect(
      await crearDependenciasHttp({ url, anon: 'A', service: 'S', fetch: otro.f, dominios: [] }).crearUsuario('a@b', 'A'),
    ).toEqual({ error: 'internal' })
  })

  it('guardarPerfil: inserta en profiles y luego upsert en authorized_emails', async () => {
    const { f, llamadas } = fetchFalso([{ status: 201 }, { status: 201 }])
    const d = crearDependenciasHttp({ url, anon: 'A', service: 'SRV', fetch: f, dominios: [] })
    const ok = await d.guardarPerfil({
      id: 'n-1', email: 'ana@usfq.edu.ec', full_name: 'Ana', student_code: '001', semester: 5, phone: '0991234567', career: 'Cine', creadoPor: 'a-1',
    })
    expect(ok).toBe(true)
    expect(llamadas[0]?.url).toBe(`${url}/rest/v1/profiles`)
    expect(JSON.parse(String(llamadas[0]?.init.body))).toEqual({
      id: 'n-1', email: 'ana@usfq.edu.ec', full_name: 'Ana', student_code: '001', role: 'student',
      semester: 5, phone: '0991234567', career: 'Cine',
    })
    expect(llamadas[1]?.url).toBe(`${url}/rest/v1/authorized_emails`)
    expect(cabecera(llamadas[1]!, 'prefer')).toMatch(/resolution=merge-duplicates/)
    expect(JSON.parse(String(llamadas[1]?.init.body))).toEqual({ email: 'ana@usfq.edu.ec', role: 'student', created_by: 'a-1' })
  })

  it('guardarPerfil: si falla profiles devuelve false y no sigue', async () => {
    const { f, llamadas } = fetchFalso([{ status: 409, body: { message: 'duplicate' } }])
    const d = crearDependenciasHttp({ url, anon: 'A', service: 'S', fetch: f, dominios: [] })
    expect(
      await d.guardarPerfil({ id: 'n', email: 'e', full_name: 'f', student_code: null, semester: null, phone: null, career: null, creadoPor: 'a' }),
    ).toBe(false)
    expect(llamadas).toHaveLength(1)
  })

  it('perfilDe: GET profiles?id=eq.<id> con la service key; sin fila → null', async () => {
    const fila = { role: 'student', email: 'ana@usfq.edu.ec', account_status: 'active' }
    const { f, llamadas } = fetchFalso([{ status: 200, body: [fila] }, { status: 200, body: [] }])
    const d = crearDependenciasHttp({ url, anon: 'A', service: 'SRV', fetch: f, dominios: [] })
    expect(await d.perfilDe(ID)).toEqual(fila)
    expect(llamadas[0]?.url).toBe(`${url}/rest/v1/profiles?id=eq.${ID}&select=role,email,account_status`)
    expect(cabecera(llamadas[0]!, 'apikey')).toBe('SRV')
    expect(await d.perfilDe(ID)).toBeNull()
  })

  it('perfilDe: error de la API → lanza (la función responde 500)', async () => {
    const { f } = fetchFalso([{ status: 500, body: {} }])
    const d = crearDependenciasHttp({ url, anon: 'A', service: 'S', fetch: f, dominios: [] })
    await expect(d.perfilDe(ID)).rejects.toThrow()
  })

  it('enviarEnlace: POST /auth/v1/otp con la anon key, sin crear usuarios y de vuelta a crear la contraseña', async () => {
    const { f, llamadas } = fetchFalso([{ status: 200, body: {} }])
    const d = crearDependenciasHttp({ url, anon: 'ANON', service: 'SRV', fetch: f, dominios: [], sitio: 'https://app.x/' })
    expect(await d.enviarEnlace('ana@usfq.edu.ec')).toBe('ok')
    expect(llamadas[0]?.url).toBe(`${url}/auth/v1/otp?redirect_to=${encodeURIComponent('https://app.x/acceso/clave')}`)
    expect(llamadas[0]?.init.method).toBe('POST')
    expect(cabecera(llamadas[0]!, 'apikey')).toBe('ANON')
    expect(JSON.parse(String(llamadas[0]?.init.body))).toEqual({ email: 'ana@usfq.edu.ec', create_user: false })
  })

  it('enviarEnlace: sin SITE_URL no manda redirect_to (Supabase usa su Site URL)', async () => {
    const { f, llamadas } = fetchFalso([{ status: 200, body: {} }])
    const d = crearDependenciasHttp({ url, anon: 'ANON', service: 'SRV', fetch: f, dominios: [] })
    await d.enviarEnlace('ana@usfq.edu.ec')
    expect(llamadas[0]?.url).toBe(`${url}/auth/v1/otp`)
  })

  it('enviarEnlace: 429 → too_many; otro error o sin red → error', async () => {
    const lento = fetchFalso([{ status: 429, body: { error_code: 'over_email_send_rate_limit' } }])
    expect(await crearDependenciasHttp({ url, anon: 'A', service: 'S', fetch: lento.f, dominios: [] }).enviarEnlace('a@usfq.edu.ec')).toBe('too_many')
    const roto = fetchFalso([{ status: 500, body: {} }])
    expect(await crearDependenciasHttp({ url, anon: 'A', service: 'S', fetch: roto.f, dominios: [] }).enviarEnlace('a@usfq.edu.ec')).toBe('error')
    const sinRed = vi.fn().mockRejectedValue(new TypeError('Failed to fetch')) as unknown as typeof fetch
    expect(await crearDependenciasHttp({ url, anon: 'A', service: 'S', fetch: sinRed, dominios: [] }).enviarEnlace('a@usfq.edu.ec')).toBe('error')
  })

  it('darDeBaja: primero el ban (100 años) y después el perfil, limpiando el bloqueo (check profiles_blocked_has_date)', async () => {
    const { f, llamadas } = fetchFalso([{ status: 200, body: { id: ID } }, { status: 204 }])
    const d = crearDependenciasHttp({ url, anon: 'A', service: 'SRV', fetch: f, dominios: [] })
    expect(await d.darDeBaja(ID)).toBe(true)
    expect(llamadas[0]?.url).toBe(`${url}/auth/v1/admin/users/${ID}`)
    expect(llamadas[0]?.init.method).toBe('PUT')
    expect(JSON.parse(String(llamadas[0]?.init.body))).toEqual({ ban_duration: '876000h' })
    expect(llamadas[1]?.url).toBe(`${url}/rest/v1/profiles?id=eq.${ID}`)
    expect(llamadas[1]?.init.method).toBe('PATCH')
    const cuerpo = JSON.parse(String(llamadas[1]?.init.body))
    expect(cuerpo).toMatchObject({ account_status: 'deactivated', blocked_until: null, block_reason: null })
    expect(typeof cuerpo.updated_at).toBe('string')
  })

  it('darDeBaja: si falla el ban no toca el perfil (la fila sigue con su botón y se reintenta)', async () => {
    const { f, llamadas } = fetchFalso([{ status: 500, body: {} }])
    const d = crearDependenciasHttp({ url, anon: 'A', service: 'S', fetch: f, dominios: [] })
    expect(await d.darDeBaja(ID)).toBe(false)
    expect(llamadas).toHaveLength(1)
  })

  it('borrarUsuario: DELETE /auth/v1/admin/users/<id>', async () => {
    const { f, llamadas } = fetchFalso([{ status: 200, body: {} }])
    await crearDependenciasHttp({ url, anon: 'A', service: 'S', fetch: f, dominios: [] }).borrarUsuario('n-1')
    expect(llamadas[0]?.url).toBe(`${url}/auth/v1/admin/users/n-1`)
    expect(llamadas[0]?.init.method).toBe('DELETE')
  })
})
