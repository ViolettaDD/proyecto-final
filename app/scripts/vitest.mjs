#!/usr/bin/env node
// `npm run test`: corre Vitest con la letra de unidad en mayúscula.
// En Windows, si la terminal está en "c:\..." (VS Code lo hace), Vitest carga su módulo dos veces
// ("C:" y "c:") y falla con "Vitest failed to find the current suite". Esto lo evita.
import { spawnSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

let dirApp = join(dirname(fileURLToPath(import.meta.url)), '..')
if (/^[a-z]:/.test(dirApp)) dirApp = dirApp[0].toUpperCase() + dirApp.slice(1)

const r = spawnSync('npx', ['vitest', 'run', ...process.argv.slice(2)], {
  cwd: dirApp,
  stdio: 'inherit',
  shell: process.platform === 'win32',
})
process.exit(r.status ?? 1)
