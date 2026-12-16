#!/usr/bin/env node
// Spec 03, T10: prueba el candado de change_request_status con DOS sesiones de administrador a la vez.
// PGlite usa una sola conexión y no puede probarlo; esto corre contra el proyecto Supabase ALOJADO.
//
//   node scripts/probar-dos-admins.mjs [--admin2 <correo>] [--rondas N]
//
// Qué hace en cada ronda:
//   1. Dos estudiantes piden la MISMA unidad en la MISMA franja (dos solicitudes En espera: se permite).
//   2. Dos sesiones de administrador aprueban una cada una, al mismo tiempo.
//   3. Lo esperado: una queda Aprobada y la otra responde `reservas.conflict` (sigue En espera).
//   4. Limpieza: la Aprobada se cancela y la otra se rechaza, con la misma sesión de admin.
// Sale con código 0 si todas las rondas dan lo esperado, 1 si no.
//
// Cuentas (tienen que existir y estar dadas de alta; el script no crea usuarios, RN-02):
//   admin 1:      demo.admin@<DEMO_DOMINIO>
//   admin 2:      --admin2 <correo>; si no se da, es otra sesión del admin 1 (el candado es por transacción).
//   estudiantes:  demo.estudiante1@ y demo.estudiante2@<DEMO_DOMINIO>
// Las sesiones se abren con un enlace de acceso generado aquí (no se manda correo ni se toca la contraseña).
//
// Necesita scripts/.env.local (NUNCA se sube) con SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY;
// SUPABASE_ANON_KEY es opcional. Las llamadas de cada sesión van con el token de esa persona, así que
// la base las trata como `authenticated` con sus permisos: la service_role solo lee y abre las sesiones.
// Avisa en el grupo antes de correrlo: crea y cambia reservas en la base alojada (AGENTS.md, anti-choque 5).
// Si el webhook de correos (A2) está activo, cada ronda manda correos de prueba (solicitud, aprobada,
// cancelada, no aprobada).
//
// PRUEBA MANUAL con dos navegadores (complementa este script):
//   1. Con dos estudiantes, pide la misma unidad en la misma franja (dos solicitudes En espera).
//   2. Abre Solicitudes como admin en un navegador y, en otro (o en una ventana privada), con otra sesión de admin.
//   3. Abre cada una su solicitud y toca "Aprobar" en los dos casi a la vez.
//   4. Lo esperado: una queda Aprobada; la otra muestra el aviso de choque y sigue En espera.

import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { randomUUID } from 'node:crypto'

const ayuda = `Uso: node scripts/probar-dos-admins.mjs [--admin2 <correo>] [--rondas N]

Prueba que dos administradores no puedan aprobar a la vez dos solicitudes que chocan (spec 03, T10).
Crea reservas de prueba en la base alojada y las deja Canceladas o Rechazadas al terminar.
Necesita scripts/.env.local con SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY.`

const args = process.argv.slice(2)
if (args.includes('--help') || args.includes('-h')) {
  console.log(ayuda)
  process.exit(0)
}
const valorDe = (bandera) => {
  const i = args.indexOf(bandera)
  return i >= 0 ? args[i + 1]?.trim() : undefined
}
const rondas = Number(valorDe('--rondas') ?? '1')
if (!Number.isInteger(rondas) || rondas < 1 || rondas > 10) {
  console.error('--rondas va de 1 a 10.')
  process.exit(1)
}

const aqui = dirname(fileURLToPath(import.meta.url))
const archivoEnv = join(aqui, '.env.local')
if (existsSync(archivoEnv)) process.loadEnvFile(archivoEnv)
const url = process.env.SUPABASE_URL
const claveServicio = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !claveServicio) {
  console.error('Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en scripts/.env.local (ver .env.example).')
  process.exit(1)
}
const dominio = process.env.DEMO_DOMINIO || 'usfq.edu.ec'
const correos = {
  admin1: `demo.admin@${dominio}`,
  admin2: (valorDe('--admin2') || `demo.admin@${dominio}`).toLowerCase(),
  estudiante1: `demo.estudiante1@${dominio}`,
  estudiante2: `demo.estudiante2@${dominio}`,
}

// La raíz no tiene node_modules: usamos el supabase-js instalado en app/.
const { createClient } = createRequire(join(aqui, '..', 'app', 'package.json'))('@supabase/supabase-js')
const opciones = { auth: { persistSession: false, autoRefreshToken: false } }
const servicio = createClient(url, claveServicio, opciones)

/** Abre una sesión propia de esa cuenta (cliente aparte), sin correo: enlace de acceso + verifyOtp. */
async function abrirSesion(correo, rolEsperado) {
  const perfil = await servicio.from('profiles').select('id, role, account_status').eq('email', correo).maybeSingle()
  if (perfil.error) throw new Error(`No se pudo leer profiles: ${perfil.error.message}`)
  if (!perfil.data) throw new Error(`${correo} no está dado de alta (créalo antes; este script no crea usuarios).`)
  if (perfil.data.role !== rolEsperado) throw new Error(`${correo} tiene rol ${perfil.data.role}, se esperaba ${rolEsperado}.`)
  if (perfil.data.account_status !== 'active') throw new Error(`${correo} no está activa (${perfil.data.account_status}).`)
  const enlace = await servicio.auth.admin.generateLink({ type: 'magiclink', email: correo })
  if (enlace.error) throw new Error(`${correo}: ${enlace.error.message}`)
  const cliente = createClient(url, process.env.SUPABASE_ANON_KEY || claveServicio, opciones)
  const { error } = await cliente.auth.verifyOtp({ type: 'magiclink', token_hash: enlace.data.properties.hashed_token })
  if (error) throw new Error(`${correo}: no se pudo abrir la sesión (${error.message})`)
  return cliente
}

/** Un día hábil desde 30 días adelante, a las 10:00–11:00 en Guayaquil (UTC−5, sin horario de verano). */
function franja(diasAdelante, hora) {
  const d = new Date(Date.now() + diasAdelante * 86_400_000)
  while ([0, 6].includes(d.getUTCDay())) d.setUTCDate(d.getUTCDate() + 1)
  const dia = d.toISOString().slice(0, 10)
  const hh = String(hora).padStart(2, '0')
  const fin = String(hora + 1).padStart(2, '0')
  return { inicio: `${dia}T${hh}:00:00-05:00`, fin: `${dia}T${fin}:00:00-05:00` }
}

/** Una unidad con número y Disponible que check_cart da por libre en la franja (descarta lo que no se reserva). */
async function elegirUnidad(estudiante, f) {
  const { data, error } = await servicio
    .from('assets')
    .select('id, name, products!inner(name)')
    .eq('status', 'available')
    .order('id')
    .limit(30)
  if (error) throw new Error(`No se pudo leer assets: ${error.message}`)
  for (const a of data) {
    const items = [{ kind: 'asset', id: a.id }]
    const revision = await estudiante.rpc('check_cart', { p_items: items, p_starts_at: f.inicio, p_ends_at: f.fin })
    if (!revision.error && revision.data.length === 0) return a
  }
  return null
}

async function pedir(estudiante, unidadId, f) {
  const { data, error } = await estudiante.rpc('create_request', {
    p_items: [{ kind: 'asset', id: unidadId }],
    p_starts_at: f.inicio,
    p_ends_at: f.fin,
    p_student_note: 'Prueba T10 (dos administradores). Se cancela sola al terminar.',
    p_request_key: randomUUID(),
  })
  if (error) throw new Error(`create_request: ${error.message}`)
  return data[0].reservation_id
}

const aprobar = (admin, id) => admin.rpc('change_request_status', { p_reservation_id: id, p_status: 'approved' })

async function ronda(n, s) {
  const f = franja(30 + n, 10)
  const unidad = await elegirUnidad(s.estudiante1, f)
  if (!unidad) throw new Error(`No hay una unidad libre el ${f.inicio.slice(0, 10)} a las 10:00.`)
  const ids = [await pedir(s.estudiante1, unidad.id, f), await pedir(s.estudiante2, unidad.id, f)]
  console.log(`Ronda ${n}: ${unidad.products.name} (${unidad.name}), ${f.inicio.slice(0, 16)}; solicitudes ${ids.join(' y ')} En espera.`)
  try {
    // Las dos aprobaciones salen juntas: cada una en su conexión y su transacción.
    const [r1, r2] = await Promise.all([aprobar(s.admin1, ids[0]), aprobar(s.admin2, ids[1])])
    const resultados = [r1, r2].map((r) => (r.error ? r.error.message : 'approved'))
    const { data: estados, error } = await servicio.from('reservations').select('id, status').in('id', ids)
    if (error) throw new Error(`No se pudo leer reservations: ${error.message}`)
    const aprobadas = estados.filter((e) => e.status === 'approved').length
    const ok = aprobadas === 1 && resultados.filter((r) => r === 'approved').length === 1 && resultados.includes('reservas.conflict')
    console.log(`  admin 1 → ${resultados[0]} · admin 2 → ${resultados[1]} · Aprobadas en la base: ${aprobadas}`)
    console.log(ok ? '  ✔ Una quedó Aprobada y la otra dio reservas.conflict.' : '  ✘ No es lo esperado.')
    return ok
  } finally {
    // Limpieza con la sesión del admin 1: la Aprobada se cancela y la En espera se rechaza.
    const { data: estados } = await servicio.from('reservations').select('id, status').in('id', ids)
    for (const e of estados ?? []) {
      const destino = e.status === 'approved' ? 'cancelled' : e.status === 'pending' ? 'declined' : null
      if (!destino) continue
      const { error } = await s.admin1.rpc('change_request_status', { p_reservation_id: e.id, p_status: destino })
      if (error) console.error(`  ⚠ No se pudo limpiar la solicitud ${e.id}: ${error.message}`)
    }
  }
}

try {
  const s = {
    admin1: await abrirSesion(correos.admin1, 'admin'),
    admin2: await abrirSesion(correos.admin2, 'admin'),
    estudiante1: await abrirSesion(correos.estudiante1, 'student'),
    estudiante2: await abrirSesion(correos.estudiante2, 'student'),
  }
  console.log(`Sesiones abiertas: ${correos.admin1}, ${correos.admin2} (sesión aparte), ${correos.estudiante1}, ${correos.estudiante2}.`)
  let todas = true
  for (let n = 1; n <= rondas; n++) todas = (await ronda(n, s)) && todas
  console.log(todas ? '\n✔ T10: el candado funciona con dos sesiones de administrador.' : '\n✘ T10: revisar change_request_status.')
  process.exit(todas ? 0 : 1)
} catch (e) {
  console.error(`✘ ${e instanceof Error ? e.message : e}`)
  process.exit(1)
}
