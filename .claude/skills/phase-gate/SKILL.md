---
name: phase-gate
description: Usa esta skill antes de decir que una tarea, una spec o un PR está "listo", "terminado" o "funciona", y antes de abrir un PR. Es la lista de verificación de fin de tarea de USFQ Reserva COCOA (typecheck, lint, test, criterios de la spec, RLS, accesibilidad, es/en, 360 px).
---

# Phase gate: verificación de fin de tarea

No digas "listo" sin haber corrido cada punto y pegado la **salida real**. Si un punto no aplica, dilo y por qué. Si algo falla, arréglalo o repórtalo como pendiente; nunca lo omitas.

## 1. Comandos (desde `app/`)
- [ ] `npm run typecheck` sin errores.
- [ ] `npm run lint` sin errores.
- [ ] `npm run test` en verde, con pruebas nuevas para la lógica nueva (TDD: la prueba falló antes de implementar).
- [ ] `npm run build` termina.
- [ ] Si se tocó navegación o una pantalla: `npm run test:e2e` (humo) en verde.

## 2. Spec
- [ ] Existe `docs/specs/0N-*/spec.md` aprobada y la tarea está en su `tasks.md`.
- [ ] Cada criterio Dado/Cuando/Entonces de la tarea se cumple, **incluidos errores y vacíos**. Lista cada uno con ✔ y cómo se comprobó.
- [ ] Cada RN-xx citada se cumple. Lo que depende de un P-xx está marcado `[PROVISIONAL P-xx]` en código y spec.
- [ ] Nada fuera de alcance se coló.

## 3. Base de datos
- [ ] Toda tabla nueva tiene `enable row level security` y políticas por rol (estudiante/admin con `is_admin()`).
- [ ] Vistas nuevas con `security_invoker = true`.
- [ ] Migración nueva (nunca editar una aplicada), nombre `YYYYMMDDHHMMSS_<carril>_<descripcion>.sql`, solo en el esquema del propio carril.
- [ ] Si cambió el esquema: se pidió aplicar a la dueña del proyecto y luego `npm run db:types` (no editar `database.ts` a mano).
- [ ] La service_role no aparece en `app/` ni en el diff.

## 4. Interfaz (DESIGN.md)
- [ ] Solo variables de `tokens.css`; ningún hex ni color suelto.
- [ ] Nombres de estado exactos (RN-35) y nunca solo color (§3, §10).
- [ ] Horas en 24 h, fechas con `lib/fechas.ts` (§8).
- [ ] Accesibilidad §10: todo lo táctil ≥ 48 px, foco visible con teclado, campos con etiqueta, errores conectados con `aria-describedby`, íconos-botón con nombre, `alt` en fotos.
- [ ] Estados de carga, vacío y error con los componentes de `EstadosPantalla`.
- [ ] Todo texto en i18n; cambiar a EN y comprobar que **no queda nada en español** (y viceversa).
- [ ] Revisado a **360 px** de ancho sin scroll horizontal, y con zoom 200 %.

## 5. Cierre
- [ ] Pasa el subagente `revisor` (diff contra spec y RN) sin fallos abiertos.
- [ ] Commits pequeños; PR con la plantilla llena.
