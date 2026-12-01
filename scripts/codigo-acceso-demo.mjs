#!/usr/bin/env node
// RESPALDO PARA LA DEMO (spec 01 §4): imprime el código de 6 dígitos de una cuenta YA dada de alta,
// sin mandar correo. Sirve si el SMTP de Supabase no llega a tiempo o se agotó el límite de envíos.
//
// Uso (desde la raíz del repo):  node scripts/codigo-acceso-demo.mjs demo.estudiante1@usfq.edu.ec
// Luego, en /acceso: escribir el correo, "Enviar código" (o no), y pegar el código impreso.
//
// Necesita scripts/.env.local (NUNCA se sube) con SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY.
// La service_role salta RLS: este script solo lo corre quien presenta, en su computadora.
// No crea usuarios: si el correo no existe, falla (RN-02).

import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ayuda = `Uso: node scripts/codigo-acceso-demo.mjs <correo>

Imprime el código de acceso de 6 dígitos de una cuenta ya dada de alta, sin enviar correo.
SOLO para la demo. Necesita scripts/.env.local con SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY.`

const correo = process.argv[2]?.trim().toLowerCase()
if (!correo || correo === '--help' || correo === '-h') {
  console.log(ayuda)
  process.exit(correo ? 0 : 1)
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

// La raíz no tiene node_modules: usamos el supabase-js instalado en app/.
const { createClient } = createRequire(join(aqui, '..', 'app', 'package.json'))('@supabase/supabase-js')
const supabase = createClient(url, claveServicio, { auth: { persistSession: false, autoRefreshToken: false } })

const { data, error } = await supabase.auth.admin.generateLink({ type: 'magiclink', email: correo })
if (error) {
  console.error(`✘ ${correo}: ${error.message}`)
  process.exit(1)
}
console.log(`Código para ${correo}: ${data.properties.email_otp}`)
console.log('Vence según "Email OTP Expiration" de Authentication (por defecto 1 h). Solo para la demo.')
