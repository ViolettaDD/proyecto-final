# USFQ Reserva COCOA

Una página web, pensada primero para el celular, para que los estudiantes de la USFQ reserven equipos y espacios del COCOA en una sola solicitud, y para que los administradores las aprueben y manejen el inventario.

Es nuestro proyecto final de Web 3 en la USFQ (noviembre y diciembre de 2026).

## Integrantes

- Emilse Simbaña
- Ariana Puerta
- Violetta Delle-Donne

## Qué hay en el repositorio

- [docs/prd/prd.md](docs/prd/prd.md): el PRD, con el problema, los usuarios, el alcance, las reglas, lo que decidió el cliente, las preguntas que siguen abiertas y cómo usamos la IA.
- [docs/prd/revision.md](docs/prd/revision.md): la revisión que le hicimos al PRD y los cambios que salieron de ahí.
- [docs/diseno/brand-board.html](docs/diseno/brand-board.html): el brand board con toda la identidad visual (se abre en el navegador).
- [docs/diseno/pantallas.png](docs/diseno/pantallas.png): nuestro layout con las ocho pantallas principales.
- [DESIGN.md](DESIGN.md): el sistema de diseño para nosotras y para el agente, con las variables CSS.

- [AGENTS.md](AGENTS.md): las reglas de trabajo para nosotras y para el agente (fuente única), con los carriles y las reglas anti-choque.
- [docs/arquitectura.md](docs/arquitectura.md), [docs/decisiones.md](docs/decisiones.md) y [docs/reparto.md](docs/reparto.md): capas, contratos entre carriles, decisiones y quién hace qué.
- [docs/specs/](docs/specs/): una carpeta por carril con su spec; [app/](app/): la página; [supabase/](supabase/): migraciones, semillas y funciones.

## Tecnología

- Página: Vite + React + TypeScript, con react-router, supabase-js e i18next (español e inglés).
- Pruebas: Vitest + Testing Library, y una prueba de humo con Playwright. Revisión de código con ESLint.
- Backend: Supabase (Postgres, inicio de sesión, fotos en Storage y RLS), Edge Functions para los correos y pg_cron para los recordatorios, como acordamos con el cliente.
- Despliegue: Render, como sitio estático ([render.yaml](render.yaml)).

## Cómo correrlo

Los pasos están en [docs/onboarding.md](docs/onboarding.md).
