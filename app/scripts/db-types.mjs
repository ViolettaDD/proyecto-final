#!/usr/bin/env node
// `npm run db:types`: regenera src/types/database.ts desde el proyecto Supabase ALOJADO.
// Requiere `npx supabase login` con una cuenta que tenga acceso al proyecto.
// Lee SUPABASE_PROJECT_ID de app/.env.local (o del entorno). Nunca edites database.ts a mano.

import { spawnSync } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dirApp = join(dirname(fileURLToPath(import.meta.url)), '..');
const archivoEnv = join(dirApp, '.env.local');
if (!process.env.SUPABASE_PROJECT_ID && existsSync(archivoEnv)) process.loadEnvFile(archivoEnv);

const id = process.env.SUPABASE_PROJECT_ID;
if (!id) {
  console.error('Falta SUPABASE_PROJECT_ID (en app/.env.local o en el entorno). Ver .env.example.');
  process.exit(1);
}

const r = spawnSync('npx', ['supabase', 'gen', 'types', 'typescript', '--project-id', id, '--schema', 'public'], {
  cwd: dirApp,
  encoding: 'utf8',
  shell: process.platform === 'win32',
  maxBuffer: 20 * 1024 * 1024,
});
if (r.status !== 0 || !r.stdout.trim()) {
  console.error(r.stderr || 'supabase gen types no devolvió nada. ¿Hiciste `npx supabase login`?');
  process.exit(1);
}

const cabecera =
  '// GENERADO con `npm run db:types`. NO EDITAR A MANO.\n' +
  '// Si hay conflicto en este archivo, se regenera (AGENTS.md, regla anti-choque 3).\n\n';
const destino = join(dirApp, 'src', 'types', 'database.ts');
writeFileSync(destino, cabecera + r.stdout.replace(/\r\n/g, '\n'));
console.log(`Tipos escritos en ${destino}`);
