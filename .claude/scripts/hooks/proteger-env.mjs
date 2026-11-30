#!/usr/bin/env node
// PreToolUse: bloquea leer, editar o buscar dentro de archivos .env* (excepto .env.example).
// Escrito en Node para que funcione igual en Windows, macOS y Linux.
// Entrada: JSON por stdin ({ tool_name, tool_input }). Salida: exit 2 + motivo en stderr = bloqueado.

import { basename } from 'node:path';

const MENSAJE =
  'Bloqueado por AGENTS.md (Seguridad): los archivos .env* no se leen ni se editan. ' +
  'Usa .env.example como referencia y pide a una integrante que configure el valor.';

/** true si el nombre de archivo es un .env real (no la plantilla). */
export function esArchivoEnv(ruta) {
  if (!ruta || typeof ruta !== 'string') return false;
  const nombre = basename(ruta.replace(/\\/g, '/'));
  return /^\.env(\..+)?$/i.test(nombre) && nombre.toLowerCase() !== '.env.example';
}

/** true si un patrón glob o texto menciona un .env real. */
export function mencionaEnv(texto) {
  if (!texto || typeof texto !== 'string') return false;
  // .env o .env.<algo> precedido por inicio, espacio, comilla, barra, = o * (no "process.env")
  const re = /(^|[\s"'`/\\=*:(<>|;,])\.env(\.[\w*.-]+)?(?![\w])/gi;
  for (const m of texto.matchAll(re)) {
    const sufijo = (m[2] ?? '').toLowerCase();
    if (sufijo !== '.example') return true;
  }
  return false;
}

export function decidir(entrada) {
  const herramienta = entrada?.tool_name ?? '';
  const t = entrada?.tool_input ?? {};
  switch (herramienta) {
    case 'Read':
    case 'Edit':
    case 'Write':
    case 'NotebookEdit':
      return esArchivoEnv(t.file_path ?? t.notebook_path);
    case 'Grep':
    case 'Glob':
      return esArchivoEnv(t.path) || mencionaEnv(t.glob) || (herramienta === 'Glob' && mencionaEnv(t.pattern));
    case 'Bash':
    case 'PowerShell':
      return mencionaEnv(t.command);
    default:
      return false;
  }
}

async function leerStdin() {
  let datos = '';
  for await (const trozo of process.stdin) datos += trozo;
  return datos;
}

const esPrincipal = process.argv[1] && import.meta.url.endsWith(basename(process.argv[1]));
if (esPrincipal) {
  try {
    const entrada = JSON.parse((await leerStdin()) || '{}');
    if (decidir(entrada)) {
      process.stderr.write(MENSAJE + '\n');
      process.exit(2);
    }
    process.exit(0);
  } catch (error) {
    // Si el hook falla, bloqueamos por seguridad solo si no pudimos leer la entrada.
    process.stderr.write(`proteger-env: no se pudo evaluar la entrada (${error.message})\n`);
    process.exit(2);
  }
}
