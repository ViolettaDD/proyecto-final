#!/usr/bin/env node
// Crea 1 administrador y 2 estudiantes de prueba en el proyecto Supabase ALOJADO.
//
// Uso (desde la raíz del repo):  node scripts/crear-usuarios-demo.mjs
// Necesita scripts/.env.local (NUNCA se sube) con:
//   SUPABASE_URL=https://<ref>.supabase.co
//   SUPABASE_SERVICE_ROLE_KEY=...      ← salta RLS: jamás con prefijo VITE_ ni en app/
//   DEMO_DOMINIO=usfq.edu.ec            ← opcional; [PROVISIONAL P-30] dominio por confirmar
//
// Idempotente: si un correo ya existe, solo actualiza su rol en app_metadata.role.
// El rol va en app_metadata (solo la service_role lo puede escribir), que es lo que lee el stub
// de useSession() hasta que el carril A cree `profiles` [PROVISIONAL PR-04].
// Valores del enum user_role: 'student' | 'admin'.
// Avisa en el grupo antes de correrlo: escribe en la base alojada (AGENTS.md, regla anti-choque 5).

import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const aqui = dirname(fileURLToPath(import.meta.url))
// La raíz no tiene node_modules: usamos el supabase-js instalado en app/ (corre antes `npm install` en app/).
const { createClient } = createRequire(join(aqui, '..', 'app', 'package.json'))('@supabase/supabase-js')
const archivoEnv = join(aqui, '.env.local')
if (existsSync(archivoEnv)) process.loadEnvFile(archivoEnv)

const url = process.env.SUPABASE_URL
const claveServicio = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !claveServicio) {
  console.error('Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en scripts/.env.local (ver .env.example).')
  process.exit(1)
}

const dominio = process.env.DEMO_DOMINIO || 'usfq.edu.ec'
const usuarios = [
  { correo: `demo.admin@${dominio}`, nombre: 'Admin Demo', rol: 'admin' },
  { correo: `demo.estudiante1@${dominio}`, nombre: 'Estudiante Demo 1', rol: 'student' },
  { correo: `demo.estudiante2@${dominio}`, nombre: 'Estudiante Demo 2', rol: 'student' },
]

const supabase = createClient(url, claveServicio, { auth: { persistSession: false, autoRefreshToken: false } })

async function buscarPorCorreo(correo) {
  for (let pagina = 1; pagina < 50; pagina++) {
    const { data, error } = await supabase.auth.admin.listUsers({ page: pagina, perPage: 200 })
    if (error) throw error
    const encontrado = data.users.find((u) => u.email?.toLowerCase() === correo.toLowerCase())
    if (encontrado || data.users.length < 200) return encontrado ?? null
  }
  return null
}

let fallos = 0
for (const u of usuarios) {
  try {
    const existente = await buscarPorCorreo(u.correo)
    if (existente) {
      const { error } = await supabase.auth.admin.updateUserById(existente.id, {
        app_metadata: { ...existente.app_metadata, role: u.rol },
        user_metadata: { ...existente.user_metadata, full_name: u.nombre },
      })
      if (error) throw error
      console.log(`✔ ya existía, rol actualizado: ${u.correo} (${u.rol})`)
    } else {
      // Sin contraseña: la primera vez se entra con el enlace al correo y se crea la contraseña (RN-03, D-48, DE-22).
      const { error } = await supabase.auth.admin.createUser({
        email: u.correo,
        email_confirm: true,
        app_metadata: { role: u.rol },
        user_metadata: { full_name: u.nombre },
      })
      if (error) throw error
      console.log(`✔ creado: ${u.correo} (${u.rol})`)
    }
  } catch (error) {
    fallos++
    console.error(`✘ ${u.correo}: ${error.message}`)
  }
}
process.exit(fallos ? 1 : 0)
