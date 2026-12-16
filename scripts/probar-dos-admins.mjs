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
//   4. Limpieza: la Aprobada se cancela y la otra se rechaza, con la sesión del admin 1.
// Sale con código 0 si todas las rondas dan lo esperado, 1 si no.
//
// LÍMITE: si las dos llamadas llegan a la base una detrás de otra, la segunda también da conflicto
// sin necesidad del candado. Por eso se corren varias rondas (5 por defecto) y se muestra si las dos
// llamadas se solaparon en el tiempo. El ✔ es necesario pero no basta: la prueba manual de abajo sigue.
//
// Cuentas (tienen que existir y estar dadas de alta; el script no crea usuarios, RN-02):
//   admin 1:      demo.admin@<DEMO_DOMINIO>
//   admin 2:      --admin2 <correo>; si no se da, es otra sesión del admin 1 (el candado es por transacción).
//   estudiantes:  demo.estudiante1@ y demo.estudiante2@<DEMO_DOMINIO>
// Las sesiones se abren con un enlace de acceso generado aquí (no se manda correo ni se toca la contraseña).
//
// Necesita scripts/.env.local (NUNCA se sube) con SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY y
// SUPABASE_ANON_KEY (la clave pública). Las llamadas de cada sesión van con la anon y el token de esa
// persona: la base las trata como `authenticated`. La service_role solo lee, abre las sesiones y
// guarda y devuelve los carritos. Antes de correrlo: `npm install` en app/ (de ahí sale supabase-js).
//
// Avisa en el grupo antes de correrlo: crea y cambia reservas en la base alojada (AGENTS.md, anti-choque 5).
// Enviar una solicitud vacía el carrito del estudiante: el script guarda el carrito de los dos estudiantes
// demo antes de empezar y lo devuelve al terminar (RN-08).
// Si el webhook de correos (A2) está activo, cada ronda manda unos 5 correos de prueba.
//
// PRUEBA MANUAL con dos navegadores (obligatoria para marcar T10):
//   1. Con dos estudiantes, pide la misma unidad en la misma franja (dos solicitudes En espera).
//   2. Abre Solicitudes como admin en un navegador y, en otro (o en una ventana privada), con otra sesión de admin.
//   3. Abre cada una su solicitud y toca "Aprobar" en los dos casi a la vez.
//   4. Lo esperado: una queda Aprobada; la otra muestra el aviso de choque y sigue En espera.

import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { randomUUID } from 'node:crypto'
import { performance } from 'node:perf_hooks'

const ayuda = `Uso: node scripts/probar-dos-admins.mjs [--admin2 <correo>] [--rondas N]

Prueba que dos administradores no puedan aprobar a la vez dos solicitudes que chocan (spec 03, T10).
Crea reservas de prueba en la base alojada y las deja Canceladas o Rechazadas al terminar.
Guarda y devuelve el carrito de los estudiantes demo (enviar una solicitud lo vacía).
--rondas: de 1 a 10 (por defecto 5).
Necesita scripts/.env.local con SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY y SUPABASE_ANON_KEY.`

const args = process.argv.slice(2)
if (args.includes('--help') || args.includes('-h')) {
  console.log(ayuda)
  process.exit(0)
}
const valorDe = (bandera) => {
  const i = args.indexOf(bandera)
  return i >= 0 ? args[i + 1]?.trim() : undefined
}
const rondas = Number(valorDe('--rondas') ?? '5')
if (!Number.isInteger(rondas) || rondas < 1 || rondas > 10) {
  console.error('--rondas va de 1 a 10.')
  process.exit(1)
}

const aqui = dirname(fileURLToPath(import.meta.url))
const archivoEnv = join(aqui, '.env.local')
if (existsSync(archivoEnv)) process.loadEnvFile(archivoEnv)
const url = process.env.SUPABASE_URL
const claveServicio = process.env.SUPABASE_SERVICE_ROLE_KEY
const clavePublica = process.env.SUPABASE_ANON_KEY
if (!url || !claveServicio || !clavePublica) {
  console.error('Faltan SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY o SUPABASE_ANON_KEY en scripts/.env.local (ver .env.example).')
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
  // Un bloqueo vencido sigue guardado como 'blocked' hasta que corre el cron: solo se descarta la baja.
  if (perfil.data.account_status === 'deactivated') throw new Error(`${correo} está dada de baja (RN-04).`)
  const enlace = await servicio.auth.admin.generateLink({ type: 'magiclink', email: correo })
  if (enlace.error) throw new Error(`${correo}: ${enlace.error.message}`)
  const cliente = createClient(url, clavePublica, opciones)
  const { error } = await cliente.auth.verifyOtp({ type: 'magiclink', token_hash: enlace.data.properties.hashed_token })
  if (error) throw new Error(`${correo}: no se pudo abrir la sesión (${error.message})`)
  return { cliente, id: perfil.data.id }
}

/** Días hábiles desde `desde` días adelante, 10:00–11:00 en Guayaquil (UTC−5, sin horario de verano). */
function* franjas(desde) {
  const d = new Date(Date.now() + desde * 86_400_000)
  for (let intentos = 0; intentos < 10; d.setUTCDate(d.getUTCDate() + 1)) {
    if ([0, 6].includes(d.getUTCDay())) continue
    intentos++
    const dia = d.toISOString().slice(0, 10)
    yield { dia, inicio: `${dia}T10:00:00-05:00`, fin: `${dia}T11:00:00-05:00` }
  }
}

/** Una unidad publicada y Disponible que check_cart da por libre; si el día no sirve (feriado), prueba el siguiente. */
async function elegirFranjaYUnidad(estudiante, desde) {
  const { data, error } = await servicio
    .from('assets')
    .select('id, name, products!inner(name)')
    .eq('status', 'available')
    .eq('published_on_web', true)
    .order('id')
    .limit(200)
  if (error) throw new Error(`No se pudo leer assets: ${error.message}`)
  if (data.length === 0) throw new Error('No hay unidades publicadas y Disponibles.')
  for (const f of franjas(desde)) {
    for (const a of data) {
      const revision = await estudiante.rpc('check_cart', { p_items: [{ kind: 'asset', id: a.id }], p_starts_at: f.inicio, p_ends_at: f.fin })
      if (revision.error) throw new Error(`check_cart: ${revision.error.message}`)
      if (revision.data.length === 0) return { f, unidad: a }
      // Si la primera unidad choca con el horario o un feriado, el día entero no sirve.
      if (['holiday', 'schedule'].includes(revision.data[0]?.reason)) break
    }
  }
  throw new Error(`No se encontró una unidad libre en 10 días hábiles desde ${desde} días adelante.`)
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

/** Aprueba y anota cuándo salió y cuándo volvió la llamada (ms desde el inicio de la ronda). */
async function aprobar(admin, id, t0) {
  const sale = performance.now() - t0
  const r = await admin.rpc('change_request_status', { p_reservation_id: id, p_status: 'approved' })
  return { resultado: r.error ? r.error.message : 'approved', sale, vuelve: performance.now() - t0 }
}

async function ronda(n, s) {
  const { f, unidad } = await elegirFranjaYUnidad(s.estudiante1.cliente, 30 + 2 * n)
  const ids = []
  try {
    ids.push(await pedir(s.estudiante1.cliente, unidad.id, f))
    ids.push(await pedir(s.estudiante2.cliente, unidad.id, f))
    console.log(`Ronda ${n}: ${unidad.products.name} (${unidad.name}), ${f.dia} 10:00–11:00; solicitudes ${ids.join(' y ')} En espera.`)
    // Las dos aprobaciones salen juntas: cada una en su conexión y su transacción.
    const t0 = performance.now()
    const [a1, a2] = await Promise.all([aprobar(s.admin1.cliente, ids[0], t0), aprobar(s.admin2.cliente, ids[1], t0)])
    const seSolaparon = a1.sale < a2.vuelve && a2.sale < a1.vuelve
    const { data: estados, error } = await servicio.from('reservations').select('id, status').in('id', ids)
    if (error) throw new Error(`No se pudo leer reservations: ${error.message}`)
    const aprobadas = estados.filter((e) => e.status === 'approved').length
    const resultados = [a1.resultado, a2.resultado]
    const ok = aprobadas === 1 && resultados.filter((r) => r === 'approved').length === 1 && resultados.includes('reservas.conflict')
    const ms = (a) => `${a.sale.toFixed(0)}–${a.vuelve.toFixed(0)} ms`
    console.log(`  admin 1 → ${a1.resultado} (${ms(a1)}) · admin 2 → ${a2.resultado} (${ms(a2)}) · Aprobadas en la base: ${aprobadas}`)
    console.log(`  Las dos llamadas ${seSolaparon ? 'se solaparon' : 'NO se solaparon (esta ronda no prueba el candado)'}.`)
    console.log(ok ? '  ✔ Una quedó Aprobada y la otra dio reservas.conflict.' : '  ✘ No es lo esperado.')
    return { ok, seSolaparon }
  } finally {
    await limpiar(s, ids)
  }
}

/** La Aprobada se cancela y la En espera se rechaza, con la sesión del admin 1. */
async function limpiar(s, ids) {
  if (ids.length === 0) return
  const { data: estados, error } = await servicio.from('reservations').select('id, status').in('id', ids)
  if (error) return console.error(`  ⚠ No se pudo leer las solicitudes ${ids.join(', ')} para limpiarlas: ${error.message}`)
  for (const e of estados) {
    const destino = e.status === 'approved' ? 'cancelled' : e.status === 'pending' ? 'declined' : null
    if (!destino) continue
    const r = await s.admin1.cliente.rpc('change_request_status', { p_reservation_id: e.id, p_status: destino })
    if (r.error) console.error(`  ⚠ No se pudo limpiar la solicitud ${e.id}: ${r.error.message}`)
  }
}

// ---------- Carritos de los estudiantes (create_request los vacía; RN-08) ----------
async function guardarCarritos(ids) {
  const { data, error } = await servicio.from('carts').select('profile_id, items, starts_at, ends_at, student_note').in('profile_id', ids)
  if (error) throw new Error(`No se pudo leer carts: ${error.message}`)
  return data
}
async function devolverCarritos(guardados) {
  for (const c of guardados) {
    const { profile_id, ...resto } = c
    const { error } = await servicio.from('carts').update(resto).eq('profile_id', profile_id)
    if (error) console.error(`⚠ No se pudo devolver el carrito de ${profile_id}: ${error.message}`)
  }
}

let guardados = []
let codigo = 1
try {
  const s = {
    admin1: await abrirSesion(correos.admin1, 'admin'),
    admin2: await abrirSesion(correos.admin2, 'admin'),
    estudiante1: await abrirSesion(correos.estudiante1, 'student'),
    estudiante2: await abrirSesion(correos.estudiante2, 'student'),
  }
  const segundo = correos.admin2 === correos.admin1 ? `${correos.admin2} (otra sesión)` : correos.admin2
  console.log(`Sesiones abiertas: ${correos.admin1}, ${segundo}, ${correos.estudiante1}, ${correos.estudiante2}.`)
  guardados = await guardarCarritos([s.estudiante1.id, s.estudiante2.id])
  let todas = true
  let solapadas = 0
  for (let n = 1; n <= rondas; n++) {
    const r = await ronda(n, s)
    todas = todas && r.ok
    if (r.seSolaparon) solapadas++
  }
  console.log(`\nRondas que dieron lo esperado: ${todas ? rondas : 'no todas'} de ${rondas}; con las llamadas solapadas: ${solapadas}.`)
  if (todas && solapadas > 0) console.log('✔ T10 (script): el candado aguantó aprobaciones al mismo tiempo. Falta la prueba manual.')
  else if (todas) console.log('? Todo dio lo esperado, pero ninguna ronda se solapó: vuelve a correrlo con más rondas.')
  else console.log('✘ T10: revisar change_request_status.')
  codigo = todas ? 0 : 1
} catch (e) {
  console.error(`✘ ${e instanceof Error ? e.message : e}`)
} finally {
  await devolverCarritos(guardados)
  if (guardados.length > 0) console.log('Carritos de los estudiantes demo devueltos como estaban.')
}
process.exit(codigo)
