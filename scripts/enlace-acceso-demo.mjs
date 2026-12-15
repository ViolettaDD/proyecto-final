#!/usr/bin/env node
// RESPALDO PARA LA DEMO (spec 01 §4.1): imprime el enlace de acceso de una cuenta YA dada de alta,
// sin mandar correo. Sirve si el correo de Supabase no llega (sin SMTP propio solo llega a miembros del
// equipo y muy pocos por hora, DT-A3) o si quien presenta no tiene acceso a ese buzón.
//
//   node scripts/enlace-acceso-demo.mjs demo.estudiante1@usfq.edu.ec [sitio]
//
// [sitio] es la URL de la página (por defecto http://localhost:5173). El enlace abre <sitio>/acceso/clave
// ya con la sesión, para crear la contraseña. Ese destino tiene que estar en Authentication > URL
// Configuration > Redirect URLs (despliegue.md §3); si no, Supabase lleva a su "Site URL".
// Se abre en el navegador donde se quiere entrar. Sirve una vez; pedir otro anula el anterior.
//
// Necesita scripts/.env.local (NUNCA se sube) con SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY.
// La service_role salta RLS: este script solo lo corre quien presenta, en su computadora.
// No crea usuarios: si el correo no existe, falla (RN-02).

import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ayuda = `Uso: node scripts/enlace-acceso-demo.mjs <correo> [sitio]

Imprime el enlace de acceso de una cuenta ya dada de alta, sin enviar correo.
Ábrelo en el navegador donde quieras entrar: lleva a crear la contraseña.
[sitio]: URL de la página (por defecto http://localhost:5173).
SOLO para la demo. Necesita scripts/.env.local con SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY.`

const correo = process.argv[2]?.trim().toLowerCase()
if (!correo || correo === '--help' || correo === '-h') {
  console.log(ayuda)
  process.exit(correo ? 0 : 1)
}

const sitio = (process.argv[3]?.trim() || 'http://localhost:5173').replace(/\/+$/, '')

const aqui = dirname(fileURLToPath(import.meta.url))
const archivoEnv = join(aqui, '.env.local')
if (existsSync(archivoEnv)) process.loadEnvFile(archivoEnv)
const url = process.env.SUPABASE_URL
const claveServicio = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !claveServicio) {
  console.error('Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en scripts/.env.local (ver .env.example).')
  process.exit(1)
}

// La raíz no tiene node_modules: usamos el supabase-js instalado en app/.
const { createClient } = createRequire(join(aqui, '..', 'app', 'package.json'))('@supabase/supabase-js')
const supabase = createClient(url, claveServicio, { auth: { persistSession: false, autoRefreshToken: false } })

// generateLink podría crear el usuario si no existe: primero se confirma que tiene perfil (RN-02).
const perfil = await supabase.from('profiles').select('id, account_status').eq('email', correo).maybeSingle()
if (perfil.error) {
  console.error(`✘ No se pudo leer profiles (¿ya se aplicó el contrato de A?): ${perfil.error.message}`)
  process.exit(1)
}
if (!perfil.data) {
  console.error(`✘ ${correo} no está dado de alta. Créalo desde Estudiantes o con crear-usuarios-demo.mjs + backfill.`)
  process.exit(1)
}
if (perfil.data.account_status === 'deactivated') {
  console.error(`✘ ${correo} está dado de baja (RN-04).`)
  process.exit(1)
}

const { data, error } = await supabase.auth.admin.generateLink({
  type: 'magiclink',
  email: correo,
  options: { redirectTo: `${sitio}/acceso/clave` },
})
if (error) {
  console.error(`✘ ${correo}: ${error.message}`)
  process.exit(1)
}
console.log(`Enlace para ${correo} (ábrelo en el navegador donde quieras entrar):`)
console.log(data.properties.action_link)
console.log('Sirve una vez y vence según "Email OTP Expiration" de Authentication (por defecto 1 h). Solo para la demo.')
