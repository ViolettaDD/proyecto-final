# USFQ Reserva COCOA

Una página web, pensada primero para el celular, para que los estudiantes de la USFQ reserven equipos y espacios del COCOA en una sola solicitud, y para que los administradores las aprueben y manejen el inventario.

Es nuestro proyecto final de Web 3 en la USFQ (noviembre y diciembre de 2026).

**URL pública:** aún no está desplegado. La configuración para Render ya está en [render.yaml](render.yaml), pero todavía no conectamos el repositorio con Render.

## Integrantes

- Emilse Simbaña
- Ariana Puerta
- Violetta Delle-Donne

## Qué hay en el repositorio

Para seguir una funcionalidad de punta a punta: **PRD → historia → spec → pantalla**.

- [docs/prd/prd.md](docs/prd/prd.md): el PRD (versión 0.4), con el problema, los usuarios, el alcance, las reglas, lo que decidió el cliente, las preguntas que siguen abiertas y cómo usamos la IA.
- [docs/prd/revision.md](docs/prd/revision.md): la revisión que le hicimos al PRD y los cambios de cada versión.
- [docs/backlog/](docs/backlog/README.md): las historias de usuario por épica, con su prioridad, su estado, su spec y sus criterios DADO / CUANDO / ENTONCES, y la tabla de trazabilidad.
- [docs/specs/](docs/specs/): una spec por carril con lo que se implementó (acceso y cuentas, catálogo e inventario, reservas) y la plantilla.
- [DESIGN.md](DESIGN.md): el sistema de diseño para nosotras y para el agente, con las variables CSS.
- [docs/diseno/](docs/diseno/): el [brand board](docs/diseno/brand-board.html) (se abre en el navegador) y nuestro [layout de pantallas](docs/diseno/pantallas.png).
- [docs/deuda-tecnica.md](docs/deuda-tecnica.md): los atajos que tomamos, por carril y por riesgo, y cómo se pagan.
- [docs/visitas/](docs/visitas/): las notas de cada reunión con el cliente; la última es la del [2 de diciembre](docs/visitas/2026-12-02.md).
- [AGENTS.md](AGENTS.md): las reglas de trabajo para nosotras y para el agente (fuente única), con la estructura del repositorio, los carriles y las reglas anti-choque.
- [docs/arquitectura.md](docs/arquitectura.md), [docs/decisiones.md](docs/decisiones.md) y [docs/reparto.md](docs/reparto.md): capas, contratos entre carriles, decisiones y quién hace qué.
- [app/](app/): la página; [supabase/](supabase/README.md): migraciones, semillas y funciones.

## Tecnología

- Página: Vite + React + TypeScript, con react-router, supabase-js e i18next (español e inglés).
- Pruebas: Vitest + Testing Library, y una prueba de humo con Playwright. Revisión de código con ESLint.
- Backend: Supabase (Postgres, inicio de sesión, fotos en Storage y RLS), Edge Functions para los correos y pg_cron para los recordatorios, como acordamos con el cliente.
- Despliegue: Render, como sitio estático ([render.yaml](render.yaml)).

## Cómo ejecutarlo

### Requisitos

- Node.js 20.12 o más nuevo (CI usa Node 22) y npm.
- Git.
- Los datos de conexión al proyecto de Supabase del equipo (la URL y la clave pública `anon`). Se los pides a la dueña del proyecto; nunca se suben al repositorio.

### Pasos

1. Clona el repositorio y entra a la carpeta de la página:

   ```bash
   git clone https://github.com/ViolettaDD/proyecto-final.git
   cd proyecto-final/app
   ```

2. Crea `app/.env.local` a partir de [.env.example](.env.example) (en Windows: `copy ..\.env.example .env.local`; en macOS o Linux: `cp ../.env.example .env.local`) y llena estas variables:

   | Variable | Para qué sirve |
   |---|---|
   | `VITE_SUPABASE_URL` | La dirección del proyecto de Supabase. |
   | `VITE_SUPABASE_ANON_KEY` | La clave pública del proyecto. |
   | `VITE_DOMINIOS_INSTITUCIONALES` | Opcional. Los dominios de correo que pueden entrar, separados por coma. |
   | `SUPABASE_PROJECT_ID` | Opcional. Solo para `npm run db:types`. |
   | `VITE_SESION_SIMULADA` | Opcional y solo en desarrollo (no viene en `.env.example`; se agrega a mano): ver "Sesión simulada". |

   La clave `service_role` **nunca** va en `app/.env.local` ni lleva el prefijo `VITE_`: solo la usan los scripts de Node, desde `scripts/.env.local` (con `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY`).

3. Instala las dependencias y levanta la página:

   ```bash
   npm ci
   npm run dev
   ```

   Se abre en http://localhost:5173.

### Sesión simulada (solo en desarrollo)

Para ver las pantallas sin iniciar sesión, pon `VITE_SESION_SIMULADA=student` (estudiante) o `VITE_SESION_SIMULADA=admin` (administrador) en `app/.env.local` y reinicia `npm run dev`. Para volver al inicio de sesión real, deja esa línea vacía o bórrala y reinicia. La sesión simulada solo funciona con `npm run dev`, nunca en el build. Con ella, lo que se guarda en la base (por ejemplo, cambiar el estado de una unidad) falla, porque no hay una cuenta real.

Para entrar con una cuenta real, el administrador tiene que haber dado de alta tu correo: al hacerlo te llega un enlace para crear tu contraseña (también puedes pedirlo en `/acceso`). Después entras con tu correo y tu contraseña. Si el correo con el enlace no llega, quien presenta puede sacarlo con `node scripts/enlace-acceso-demo.mjs <correo>` desde la raíz (necesita `scripts/.env.local`; ver la [spec 01](docs/specs/01-acceso-y-cuentas/spec.md), §4).

### Comprobaciones (desde `app/`)

```bash
npm run typecheck   # TypeScript estricto
npm run lint        # ESLint
npm run test        # pruebas unitarias con Vitest
npm run build       # typecheck y build de producción en app/dist
npm run test:e2e    # prueba de humo con Playwright (la primera vez: npx playwright install chromium)
```

CI corre las cuatro primeras en cada PR. Si `router.test.tsx` o `AuthProvider.test.tsx` fallan en tu computadora, revisa que `VITE_SESION_SIMULADA` esté vacía en `app/.env.local` (ver DT-E2 en la [deuda técnica](docs/deuda-tecnica.md)).
