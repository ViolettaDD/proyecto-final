#!/usr/bin/env node
// PostToolUse: después de editar o escribir un archivo .ts/.tsx dentro de app/, corre `npm run typecheck`.
// Si falla, sale con código 2 para que Claude vea los errores y los corrija.

import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

async function leerStdin() {
  let datos = '';
  for await (const trozo of process.stdin) datos += trozo;
  return datos;
}

const entrada = JSON.parse((await leerStdin()) || '{}');
const archivo = entrada?.tool_input?.file_path;
const raiz = process.env.CLAUDE_PROJECT_DIR || entrada?.cwd || process.cwd();
const dirApp = join(raiz, 'app');

if (!archivo || !/\.(ts|tsx|mts|cts)$/i.test(archivo)) process.exit(0);
const rel = relative(dirApp, resolve(archivo)).replace(/\\/g, '/');
if (rel.startsWith('..') || rel.startsWith('/') || /^[a-z]:/i.test(rel)) process.exit(0);
if (rel.startsWith('node_modules/') || rel.startsWith('dist/')) process.exit(0);
if (!existsSync(join(dirApp, 'node_modules'))) process.exit(0); // sin npm install no hay tsc

const r = spawnSync('npm', ['run', 'typecheck', '--silent'], {
  cwd: dirApp,
  encoding: 'utf8',
  shell: process.platform === 'win32', // npm es npm.cmd en Windows
});

if (r.status !== 0) {
  const salida = `${r.stdout ?? ''}${r.stderr ?? ''}`.trim().split('\n').slice(-40).join('\n');
  process.stderr.write(`typecheck falló después de editar app/${rel}:\n${salida}\n`);
  process.exit(2);
}
process.exit(0);
