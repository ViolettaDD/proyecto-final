# USFQ Reserva COCOA

Una página web, pensada primero para el celular, para que los estudiantes de la USFQ reserven equipos y espacios del COCOA en una sola solicitud, y para que los administradores las aprueben y manejen el inventario.

Es nuestro proyecto final de Web 3 en la USFQ (noviembre y diciembre de 2026).

**URL pública:** aún no está desplegado. La configuración para Render ya está en [render.yaml](render.yaml); lo que falta está en la [deuda técnica](docs/deuda-tecnica.md) (DT-03).

## Integrantes

- Emilse Simbaña
- Ariana Puerta
- Violetta Delle-Donne

## Qué hay en el repositorio

El camino de cualquier funcionalidad es **PRD → historia → spec → pantalla**: cada punto del PRD tiene su historia en el backlog, cada historia apunta a su spec, y la spec dice en qué pantalla se ve.

- [docs/prd/prd.md](docs/prd/prd.md): el PRD (versión 0.4), con el problema, los usuarios, el alcance, las reglas, lo que decidió el cliente, las preguntas que siguen abiertas y cómo usamos la IA.
- [docs/prd/revision.md](docs/prd/revision.md): las revisiones que le hicimos al PRD y los cambios que salieron de ahí.
- [docs/backlog/](docs/backlog/README.md): las historias de usuario por épica, con su estado real y sus criterios DADO / CUANDO / ENTONCES, y la tabla de trazabilidad.
- [docs/specs/](docs/specs/): una spec por carril (acceso, catálogo y reservas), con sus tareas.
- [DESIGN.md](DESIGN.md) y [docs/diseno/](docs/diseno/): el sistema de diseño con las variables CSS, el [brand board](docs/diseno/brand-board.html) (se abre en el navegador) y [nuestras pantallas](docs/diseno/pantallas.png).
- [docs/visitas/](docs/visitas/2026-12-02.md): las notas de las visitas al cliente.
- [docs/deuda-tecnica.md](docs/deuda-tecnica.md): los atajos que tomamos, su riesgo y cómo se pagan.
- [AGENTS.md](AGENTS.md): las reglas de trabajo para nosotras y para el agente (fuente única): stack, estructura del repositorio, comandos, carriles y flujo.
- [docs/arquitectura.md](docs/arquitectura.md), [docs/decisiones.md](docs/decisiones.md) y [docs/reparto.md](docs/reparto.md): capas, contratos entre carriles, decisiones y quién hace qué.
- [app/](app/): la página; [supabase/](supabase/): migraciones, semillas y funciones.

## Tecnología

- Página: Vite + React + TypeScript, con react-router, supabase-js e i18next (español e inglés).
- Pruebas: Vitest + Testing Library, y una prueba de humo con Playwright. Revisión de código con ESLint.
- Backend: Supabase (Postgres, inicio de sesión, fotos en Storage y RLS), Edge Functions y pg_cron, como acordamos con el cliente.
- Despliegue: Render, como sitio estático ([render.yaml](render.yaml)).

## Cómo ejecutarlo

### Requisitos

- Node.js 20.12 o más nuevo (trae npm) y Git.
- Acceso al proyecto Supabase del equipo, para sacar la URL y la clave pública (*anon key*). Sin ellas la página abre, pero no carga datos.

### Pasos

1. Clona el repositorio y entra a la carpeta de la app:
   ```
   git clone https://github.com/ViolettaDD/proyecto-final.git
   cd proyecto-final/app
   ```
2. Crea `app/.env.local` a partir de [.env.example](.env.example) (está en la raíz) y llena estas variables con los datos del proyecto Supabase:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_DOMINIOS_INSTITUCIONALES` (opcional; los dominios de correo permitidos, separados por coma)
   - `SUPABASE_PROJECT_ID` (solo para `npm run db:types`)

   Este archivo nunca se sube al repositorio. La clave `service_role` nunca va aquí: solo en `scripts/.env.local`, para los scripts de Node (ver [AGENTS.md](AGENTS.md#seguridad)).
3. Instala las dependencias y arranca la página:
   ```
   npm ci
   npm run dev
   ```
   Se abre en http://localhost:5173.

### Sesión simulada (solo para desarrollo)

Para ver las pantallas sin iniciar sesión, agrega a `app/.env.local` la línea `VITE_SESION_SIMULADA=student` (o `admin`) y reinicia `npm run dev`. Para apagarla, deja la línea vacía o bórrala y reinicia. Solo funciona con `npm run dev`, nunca en la versión publicada, y no tiene permisos reales: la base no la deja guardar cambios.

En Windows (PowerShell) hay que editar el archivo: `$env:VITE_SESION_SIMULADA=''` no la apaga, porque Vite vuelve a leer `app/.env.local`.

### Comandos de comprobación (desde `app/`)

| Comando | Qué hace |
|---|---|
| `npm run typecheck` | Revisa los tipos de TypeScript |
| `npm run lint` | Revisa el código con ESLint |
| `npm run test` | Corre las pruebas unitarias (Vitest) |
| `npm run build` | Arma la versión de producción en `app/dist` |
| `npm run test:e2e` | Corre la prueba de humo con Playwright (la primera vez: `npx playwright install chromium`) |

Si tienes `app/.env.local` con Supabase configurado, dos pruebas fallan en local aunque en CI pasan (ver [deuda técnica, DT-05](docs/deuda-tecnica.md)). Para correrlas como en CI, en Git Bash: `VITE_SUPABASE_URL= VITE_SUPABASE_ANON_KEY= VITE_SESION_SIMULADA= npm run test`.
