// Edge Function crear-estudiante (carril A, docs/specs/01-acceso-y-cuentas/spec.md §5).
// Un administrador da de alta un correo institucional (RN-02, D-03). Es la ÚNICA forma de crear cuentas.
//
// Un solo archivo para pegarlo en Supabase > Edge Functions > Deploy a new function > Via Editor
// (ver docs/specs/01-acceso-y-cuentas/despliegue.md). "Verify JWT" ENCENDIDO.
//
// Variables (Supabase las inyecta solas): SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY.
// Secretos propios (Edge Functions > Secrets): ALLOWED_DOMAINS="usfq.edu.ec,estud.usfq.edu.ec" [PROVISIONAL P-30]
// y SITE_URL (opcional) = URL de la página, para que el enlace del correo vuelva a <SITE_URL>/acceso/clave.
// La service_role vive SOLO aquí (nunca en app/ ni en el repo).
//
// POST { action: 'create', email, full_name, student_code?, semester?, phone?, career? }   (RN-40, [PROVISIONAL P-45])
//  → 201 { id, email_sent } · 400 { error: invalid_body | invalid_domain | invalid_name | invalid_code | invalid_semester
//                          | invalid_phone | invalid_career | unsupported_action }
//  → 403 { error: not_admin } · 409 { error: already_exists } · 500 { error: internal }
// POST { action: 'deactivate', user_id }  (baja con ban, RN-04; solo estudiantes)
//  → 200 { id } · 400 { error: invalid_body } · 403 { error: not_admin } · 404 { error: not_found } · 500 { error: internal }
// POST { action: 'send_access', user_id }  (reenviar el enlace de acceso; estudiantes activos o bloqueados, DE-23)
//  → 200 { sent: true } · 400 · 403 · 404 { error: not_found } · 429 { error: too_many } · 500 { error: internal }
// La cuenta se crea SIN contraseña. Al crearla se le manda un enlace al correo; al abrirlo crea su
// contraseña (RN-03, D-48). [PROVISIONAL DE-22] Es enlace porque la plantilla no se puede cambiar sin plan pago.

// ---------- Lógica pura (se prueba con Vitest: app/tests/unit/acceso/crearEstudiante.test.ts) ----------

export interface DatosAlta {
  email: string
  full_name: string
  student_code: string | null
  /** RN-40 [PROVISIONAL P-45]: opcionales. */
  semester: number | null
  phone: string | null
  career: string | null
}

export type ResultadoValidacion = { ok: true; datos: DatosAlta } | { ok: false; error: string }

/** Igual que app/src/features/acceso/dominio.ts (no se puede importar desde aquí). */
export function leerDominios(valor: string | undefined): string[] {
  const lista = (valor ?? '')
    .split(',')
    .map((d) => d.trim().toLowerCase())
    .filter(Boolean)
  return lista.length > 0 ? lista : ['usfq.edu.ec', 'estud.usfq.edu.ec']
}

export function validarAlta(cuerpo: unknown, dominios: readonly string[]): ResultadoValidacion {
  if (typeof cuerpo !== 'object' || cuerpo === null) return { ok: false, error: 'invalid_body' }
  const c = cuerpo as Record<string, unknown>
  const email = typeof c.email === 'string' ? c.email.trim().toLowerCase() : ''
  const m = /^[^\s@]+@([^\s@]+)$/.exec(email)
  if (!m || !dominios.includes(m[1] ?? '')) return { ok: false, error: 'invalid_domain' }
  const fullName = typeof c.full_name === 'string' ? c.full_name.trim() : ''
  if (fullName === '' || fullName.length > 120) return { ok: false, error: 'invalid_name' }
  const codigo = typeof c.student_code === 'string' ? c.student_code.trim() : ''
  if (codigo !== '' && !/^[A-Za-z0-9-]{1,20}$/.test(codigo)) return { ok: false, error: 'invalid_code' }

  // Mismas reglas que los check de profiles (migración *_acceso_profile_extra_fields.sql) y que la página.
  const semestreTexto = typeof c.semester === 'number' ? String(c.semester) : typeof c.semester === 'string' ? c.semester.trim() : ''
  if (semestreTexto !== '' && !/^([1-9]|1[0-2])$/.test(semestreTexto)) return { ok: false, error: 'invalid_semester' }
  const telefono = typeof c.phone === 'string' ? c.phone.trim().replace(/\s+/g, ' ') : ''
  const digitos = telefono.replace(/[^0-9]/g, '').length
  if (telefono !== '' && (!/^\+?[0-9 ]+$/.test(telefono) || digitos < 7 || digitos > 15)) return { ok: false, error: 'invalid_phone' }
  const carrera = typeof c.career === 'string' ? c.career.trim() : ''
  if (carrera.length > 80) return { ok: false, error: 'invalid_career' }

  return {
    ok: true,
    datos: {
      email,
      full_name: fullName,
      student_code: codigo === '' ? null : codigo,
      semester: semestreTexto === '' ? null : Number(semestreTexto),
      phone: telefono === '' ? null : telefono,
      career: carrera === '' ? null : carrera,
    },
  }
}

const PATRON_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function validarBaja(cuerpo: unknown): { ok: true; id: string } | { ok: false; error: 'invalid_body' } {
  const id = (cuerpo as { user_id?: unknown } | null)?.user_id
  return typeof id === 'string' && PATRON_UUID.test(id) ? { ok: true, id: id.toLowerCase() } : { ok: false, error: 'invalid_body' }
}

/** 876000 h = 100 años: Auth no tiene "para siempre" (spec 01 §5). */
export const BAN_BAJA = '876000h'

export interface Perfil {
  role: string
  email: string
  account_status: string
}

export type ResultadoEnvio = 'ok' | 'too_many' | 'error'

export interface Dependencias {
  dominios: readonly string[]
  /** Usuario dueño del JWT y su rol de app_metadata (la misma fuente que is_admin()). */
  quienLlama(authorization: string): Promise<{ id: string; rol: string | null } | null>
  /** Crea el usuario en Auth como student. */
  crearUsuario(email: string, fullName: string): Promise<{ id: string } | { error: 'already_exists' | 'internal' }>
  /** Inserta en profiles y authorized_emails. false si falló. */
  guardarPerfil(p: DatosAlta & { id: string; creadoPor: string }): Promise<boolean>
  borrarUsuario(id: string): Promise<void>
  /** Rol, correo y estado en profiles; null si no hay fila. Lanza si la API falla. */
  perfilDe(id: string): Promise<Perfil | null>
  /**
   * Manda el enlace de acceso (plantilla "Magic Link" de Supabase). 'too_many': Supabase respondió 429, por el
   * límite por correo (60 s), el del proyecto (pocos por hora sin SMTP propio, DT-A3) o el de IP.
   */
  enviarEnlace(email: string): Promise<ResultadoEnvio>
  /** Ban en Auth y después account_status = 'deactivated' (sin bloqueo). Se puede repetir sin daño. false si falló una parte. */
  darDeBaja(id: string): Promise<boolean>
}

const CORS: Record<string, string> = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type',
  'access-control-allow-methods': 'POST, OPTIONS',
}

function responder(status: number, cuerpo: unknown): Response {
  return new Response(JSON.stringify(cuerpo), { status, headers: { ...CORS, 'content-type': 'application/json' } })
}

export function crearManejador(d: Dependencias) {
  return async function manejar(req: Request): Promise<Response> {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS })
    if (req.method !== 'POST') return responder(405, { error: 'method_not_allowed' })

    const authorization = req.headers.get('authorization') ?? ''
    const quien = authorization ? await d.quienLlama(authorization) : null
    if (!quien || quien.rol !== 'admin') return responder(403, { error: 'not_admin' })

    let cuerpo: unknown
    try {
      cuerpo = await req.json()
    } catch {
      return responder(400, { error: 'invalid_body' })
    }
    const accion = (cuerpo as { action?: unknown } | null)?.action
    if (accion === 'deactivate') return darDeBaja(cuerpo)
    if (accion === 'send_access') return reenviarAcceso(cuerpo)
    if (accion !== 'create') return responder(400, { error: 'unsupported_action' })

    const v = validarAlta(cuerpo, d.dominios)
    if (!v.ok) return responder(400, { error: v.error })

    const creado = await d.crearUsuario(v.datos.email, v.datos.full_name)
    if ('error' in creado) {
      return creado.error === 'already_exists'
        ? responder(409, { error: 'already_exists' })
        : responder(500, { error: 'internal' })
    }
    const guardado = await d.guardarPerfil({ ...v.datos, id: creado.id, creadoPor: quien.id })
    if (!guardado) {
      await d.borrarUsuario(creado.id) // no dejar una cuenta a medias
      return responder(500, { error: 'internal' })
    }
    // CA-21: si el correo no sale, la cuenta queda igual; la página ofrece "Reenviar acceso".
    let envio: ResultadoEnvio = 'error'
    try {
      envio = await d.enviarEnlace(v.datos.email)
    } catch {
      envio = 'error'
    }
    return responder(201, { id: creado.id, email_sent: envio === 'ok' })
  }

  async function reenviarAcceso(cuerpo: unknown): Promise<Response> {
    const v = validarBaja(cuerpo)
    if (!v.ok) return responder(400, { error: v.error })
    try {
      // El correo sale del perfil, nunca del cuerpo. Una cuenta dada de baja no recibe nada.
      const perfil = await d.perfilDe(v.id)
      if (!perfil || perfil.role !== 'student' || perfil.account_status === 'deactivated') {
        return responder(404, { error: 'not_found' })
      }
      const envio = await d.enviarEnlace(perfil.email)
      if (envio === 'too_many') return responder(429, { error: 'too_many' })
      if (envio !== 'ok') return responder(500, { error: 'internal' })
      return responder(200, { sent: true })
    } catch {
      return responder(500, { error: 'internal' })
    }
  }

  async function darDeBaja(cuerpo: unknown): Promise<Response> {
    const v = validarBaja(cuerpo)
    if (!v.ok) return responder(400, { error: v.error })
    try {
      // Nunca se da de baja a un admin (ni a sí mismo): se trata como inexistente.
      if ((await d.perfilDe(v.id))?.role !== 'student') return responder(404, { error: 'not_found' })
      if (!(await d.darDeBaja(v.id))) return responder(500, { error: 'internal' })
      return responder(200, { id: v.id })
    } catch {
      return responder(500, { error: 'internal' })
    }
  }
}

// ---------- Capa HTTP (Auth Admin + REST con fetch). Sin supabase-js: el editor del panel de
// Supabase no empaqueta imports dinámicos y con uno la función se caía al arrancar (WORKER_ERROR).

export interface ConfigHttp {
  url: string
  /** SUPABASE_ANON_KEY: para validar el JWT de quien llama. */
  anon: string
  /** SUPABASE_SERVICE_ROLE_KEY: solo aquí, nunca en el frontend. */
  service: string
  dominios: readonly string[]
  /** SITE_URL: a dónde vuelve el enlace del correo. Sin ella, Supabase usa su "Site URL". */
  sitio?: string
  fetch: typeof fetch
}

export function crearDependenciasHttp(c: ConfigHttp): Dependencias {
  const base = c.url.replace(/\/+$/, '')
  const comoServicio = (extra: Record<string, string> = {}) => ({
    apikey: c.service,
    Authorization: `Bearer ${c.service}`,
    'content-type': 'application/json',
    ...extra,
  })
  return {
    dominios: c.dominios,

    async quienLlama(authorization) {
      const r = await c.fetch(`${base}/auth/v1/user`, { headers: { Authorization: authorization, apikey: c.anon } })
      if (!r.ok) return null
      const u = (await r.json()) as { id?: unknown; app_metadata?: { role?: unknown } }
      if (typeof u.id !== 'string') return null
      const rol = u.app_metadata?.role
      return { id: u.id, rol: typeof rol === 'string' ? rol : null }
    },

    async crearUsuario(email, fullName) {
      const r = await c.fetch(`${base}/auth/v1/admin/users`, {
        method: 'POST',
        headers: comoServicio(),
        body: JSON.stringify({
          email,
          email_confirm: true,
          app_metadata: { role: 'student' }, // la verdad del rol (is_admin() la lee del JWT)
          user_metadata: { full_name: fullName },
        }),
      })
      const cuerpo = (await r.json().catch(() => ({}))) as { id?: unknown; error_code?: unknown; code?: unknown; msg?: unknown }
      if (r.ok && typeof cuerpo.id === 'string') return { id: cuerpo.id }
      const texto = `${String(cuerpo.error_code ?? cuerpo.code ?? '')} ${String(cuerpo.msg ?? '')}`
      return { error: /email_exists|already.*registered|already exists/i.test(texto) ? 'already_exists' : 'internal' }
    },

    async guardarPerfil(p) {
      const perfil = await c.fetch(`${base}/rest/v1/profiles`, {
        method: 'POST',
        headers: comoServicio({ Prefer: 'return=minimal' }),
        body: JSON.stringify({
          id: p.id,
          email: p.email,
          full_name: p.full_name,
          student_code: p.student_code,
          role: 'student', // espejo de app_metadata.role
          semester: p.semester,
          phone: p.phone,
          career: p.career,
        }),
      })
      if (!perfil.ok) return false
      const autorizado = await c.fetch(`${base}/rest/v1/authorized_emails`, {
        method: 'POST',
        headers: comoServicio({ Prefer: 'resolution=merge-duplicates,return=minimal' }),
        body: JSON.stringify({ email: p.email, role: 'student', created_by: p.creadoPor }),
      })
      return autorizado.ok
    },

    async borrarUsuario(id) {
      await c.fetch(`${base}/auth/v1/admin/users/${encodeURIComponent(id)}`, { method: 'DELETE', headers: comoServicio() })
    },

    async perfilDe(id) {
      const r = await c.fetch(`${base}/rest/v1/profiles?id=eq.${encodeURIComponent(id)}&select=role,email,account_status`, {
        headers: comoServicio(),
      })
      if (!r.ok) throw new Error(`profiles ${r.status}`)
      const filas = (await r.json()) as Array<{ role?: unknown; email?: unknown; account_status?: unknown }>
      const fila = filas[0]
      if (!fila || typeof fila.role !== 'string' || typeof fila.email !== 'string') return null
      return { role: fila.role, email: fila.email, account_status: String(fila.account_status ?? '') }
    },

    async enviarEnlace(email) {
      // Mismo endpoint que signInWithOtp de la página, con la anon key y sin crear usuarios.
      const sitio = (c.sitio ?? '').trim().replace(/\/+$/, '')
      const destino = sitio ? `?redirect_to=${encodeURIComponent(`${sitio}/acceso/clave`)}` : ''
      try {
        const r = await c.fetch(`${base}/auth/v1/otp${destino}`, {
          method: 'POST',
          headers: { apikey: c.anon, 'content-type': 'application/json' },
          body: JSON.stringify({ email, create_user: false }),
        })
        if (r.ok) return 'ok'
        return r.status === 429 ? 'too_many' : 'error'
      } catch {
        return 'error'
      }
    },

    async darDeBaja(id) {
      // Primero el ban: no recibe enlace, no entra con contraseña y no renueva el token (RN-04).
      // Si falla, el perfil no cambia, la fila sigue con su botón y el admin reintenta.
      const ban = await c.fetch(`${base}/auth/v1/admin/users/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: comoServicio(),
        body: JSON.stringify({ ban_duration: BAN_BAJA }),
      })
      if (!ban.ok) return false
      // Se limpia el bloqueo: el check profiles_blocked_has_date exige fecha y motivo SOLO si está 'blocked'.
      const perfil = await c.fetch(`${base}/rest/v1/profiles?id=eq.${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: comoServicio({ Prefer: 'return=minimal' }),
        body: JSON.stringify({
          account_status: 'deactivated',
          blocked_until: null,
          block_reason: null,
          updated_at: new Date().toISOString(),
        }),
      })
      return perfil.ok
    },
  }
}

// ---------- Arranque en Supabase (Deno). En Vitest no existe Deno y no se ejecuta. ----------

interface DenoMinimo {
  serve(manejar: (req: Request) => Promise<Response>): unknown
  env: { get(clave: string): string | undefined }
}

const deno = (globalThis as { Deno?: DenoMinimo }).Deno

if (deno) {
  const env = (k: string) => deno.env.get(k) ?? ''
  deno.serve(
    crearManejador(
      crearDependenciasHttp({
        url: env('SUPABASE_URL'),
        anon: env('SUPABASE_ANON_KEY'),
        service: env('SUPABASE_SERVICE_ROLE_KEY'),
        dominios: leerDominios(deno.env.get('ALLOWED_DOMAINS')),
        sitio: deno.env.get('SITE_URL'),
        fetch: (...args) => fetch(...args),
      }),
    ),
  )
}