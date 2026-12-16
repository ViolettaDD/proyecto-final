# Tareas — Spec 01 Acceso, cuentas y correos (carril A)

> En orden. Una tarea = un commit. Antes de cerrar cada una: `npm run typecheck`, `lint`, `test`, `build` (salida real) + `phase-gate`.
> Nada se aplica a la base ni se despliega desde el agente: se dejan archivos e instrucciones.
> **[demo-miércoles]** = recorrido de la spec §13 · **[después]** = con su razón en la spec.

## T1. Lógica pura de acceso  [demo-miércoles]
- **Qué:** `features/acceso/dominio.ts` (normalizar correo, `esCorreoInstitucional(correo, dominios)`, leer `VITE_DOMINIOS_INSTITUCIONALES`), `features/acceso/estadoCuenta.ts` (texto de bloqueo "Bloqueada hasta el mié 9 dic" con `lib/fechas.ts`, estado efectivo en TS igual a `effective_status`), `features/acceso/errores.ts` (código de Supabase/Edge → clave i18n, nunca texto técnico).
- **Terminado cuando:** pruebas Vitest primero (en rojo) y luego en verde en `tests/unit/acceso/`: mayúsculas y espacios, `gmail.com` rechazado, subdominio no listado rechazado, bloqueo vencido = activa, fecha en es/en, error desconocido → genérico.
- [x] Hecho

## T2. `useSession()` real  [demo-miércoles]
- **Qué:** `app/AuthProvider.tsx` (compartido: PR pequeño y avisado). Rol desde `app_metadata.role`; lee `profiles` (`*, effective_status`); expone `perfil`; si es `deactivated` → `signOut` + motivo `baja`; si falla la red, no expulsa. La sesión simulada sigue solo en dev, con un perfil de ejemplo. `vite-env.d.ts`: `VITE_DOMINIOS_INSTITUCIONALES`.
- **Terminado cuando:** las pruebas de `resolverPerfil` (ampliadas) cubren el rol del JWT, el bloqueo vencido, la baja y el perfil ausente; las pruebas existentes del router siguen en verde.
- [x] Hecho

## T3. Pantalla Login con código  [demo-miércoles]
- **Qué:** `features/acceso/PaginaAcceso.tsx` (correo → código, reenviar a los 60 s, mensaje uniforme, `?motivo=`), `routes.tsx`, `locales/{es,en}/acceso.json`.
- **Terminado cuando:** las pruebas (Testing Library, Supabase simulado) cubren: dominio inválido sin llamar a Supabase; correo inexistente con el mismo texto que el feliz; código malo; redirección por rol; EN sin español; sin "Crear cuenta" ni Google.
- [x] Hecho

## T4. Pantalla Perfil  [demo-miércoles]
- **Qué:** `features/acceso/PaginaPerfil.tsx`: datos, `EtiquetaEstado` de cuenta, aviso de bloqueo con fecha y motivo, "Cerrar sesión".
- **Terminado cuando:** las pruebas cubren activa, bloqueada (texto exacto con fecha), cerrar sesión que llama `signOut`, y EN.
- [x] Hecho

## T5. Edge Function `crear-estudiante` (alta)  [demo-miércoles]
- **Qué:** `supabase/functions/crear-estudiante/index.ts` en un solo archivo (para pegar en el editor del panel): CORS, verificar admin por JWT, dominio por `ALLOWED_DOMAINS`, `createUser` + `profiles` + `authorized_emails`, y deshacer el usuario si falla el perfil. La validación de entrada va en una función pura exportada.
- **Terminado cuando:** la validación pura tiene pruebas Vitest (`tests/unit/acceso/crearEstudiante.test.ts`); el archivo no importa nada del frontend ni usa claves fijas. **No se despliega**: queda en T9.
- [x] Hecho

## T6. Pantalla Estudiantes (lista, alta, bloquear y desbloquear)  [demo-miércoles]
- **Qué:** `features/acceso/PaginaEstudiantes.tsx`: lista desde `profiles` (`*, effective_status`), formulario de alta → `functions.invoke('crear-estudiante')`, Bloquear (motivo + fecha antes de confirmar) → `rpc('block_student')`, Desbloquear → `rpc('unblock_student')`, "Cerrar sesión" en la barra (Q-1).
- **Terminado cuando:** las pruebas cubren lista vacía, alta feliz, alta con `409` y `400` (mensajes de la spec), bloqueo que muestra "Bloqueada hasta el …", error con Reintentar, y EN.
- [x] Hecho

## T7. Script de respaldo para la demo  [demo-miércoles]
- **Qué:** `auth.admin.generateLink({ type: 'magiclink' })` con la service_role de `scripts/.env.local`. No crea usuarios (si no existe, falla). Desde el 15 dic es `scripts/enlace-acceso-demo.mjs <correo> [sitio]` e imprime el enlace (T24); antes imprimía `email_otp`.
- **Terminado cuando:** `node --check` pasa y la ayuda (`--help`) se imprime sin `.env.local`; avisa que es solo para la demo.
- [x] Hecho

## T8. Tipos y contrato en la arquitectura  [demo-miércoles]
- **Qué:** `features/acceso/tipos.ts` (contrato §5); `docs/arquitectura.md` y `docs/specs/0{1,3}-*/README.md`: `can_request` → `is_blocked`, sin `enviar-enlace-acceso`.
- **Terminado cuando:** `grep can_request` no encuentra nada fuera del historial; typecheck en verde.
- [x] Hecho. Queda `docs/specs/03-reservas/README.md` (de la dueña de C, AGENTS.md regla 1): se le pide en el PR (Q-C1).

## T9. `despliegue.md` paso a paso  [demo-miércoles]
- **Qué:** `docs/specs/01-acceso-y-cuentas/despliegue.md`: SQL Editor (orden y verificación), Authentication (registro apagado, plantilla con `{{ .Token }}`, SMTP, límites, URLs), Edge Function por el editor del panel, Secrets, variable de Render, y una lista de comprobación del recorrido de la demo.
- **Terminado cuando:** cada paso dice quién lo hace, dónde se hace clic y cómo se verifica.
- [x] Hecho

## T10. Cierre por inactividad  [después — la primera]
- **Qué:** `useCierrePorInactividad` (en `AuthProvider`, compartido): `localStorage`, revisión cada minuto y al volver a la pestaña, `signOut` + `/acceso?motivo=inactividad`.
- **Terminado cuando:** las pruebas con relojes falsos cubren 59 min (sigue), 60 min (cierra), actividad en otra pestaña (sigue) y que el carrito no se toca.
- [x] Hecho

## T11. Baja con ban  [después]
- Reemplazada por **T19** (12 dic).

## T12. Correos: `enviar-correo` + webhook  [después]
- **Qué:** la función con plantillas es, filtro RN-32 y `WEBHOOK_SECRET`; instrucciones del webhook sobre `reservations`.
- **Depende de:** la tabla `reservations` de C y un dominio verificado en Resend.
- [ ] Hecho

## T13. pg_cron: recordatorios y fin de bloqueos; `account_blocks`; `settings`  [después]
- [ ] Hecho

---

# Actualización del 12 dic 2026: contraseñas (D-48), baja y más datos del alta
> Rama `feat/acceso-contrasenas`. Spec §4, §5, §10 y CA-15 a CA-20. T10 (inactividad) sigue pendiente.

## T14. Documentos: D-48, RN-03 y la spec
- **Qué:** PRD (D-48, RN-03, alcance 1, P-05, §5), `revision.md` (punto 33), spec 01, backlog E1, `deuda-tecnica.md` (sin DT-A2), `decisiones.md` (DE-21), `AGENTS.md` (regla de acceso).
- **Terminado cuando:** `grep "no guardamos contraseñas"` no encuentra nada vigente y cada historia enlaza a su CA.
- [x] Hecho

## T15. Lógica pura de contraseñas
- **Qué:** `features/acceso/clave.ts` (`LARGO_MIN_CLAVE`, `validarClaveNueva`, `necesitaClave`) y `claveErrorNuevaClave` en `errores.ts`.
- **Terminado cuando:** las pruebas de `tests/unit/acceso/clave.test.ts` y `errores.test.ts` cubren corta, no coincide, válida, marca ausente / `false` / `true`, `weak_password`, `same_password`, `reauthentication_needed` y red.
- [x] Hecho

## T16. `necesitaClave` en la sesión y en `GuardiaRol` (compartido, avisar en el grupo)
- **Terminado cuando:** con sesión y sin `password_set`, una ruta protegida lleva a `/acceso/clave`; la sesión simulada no lo pide; las pruebas del router siguen en verde.
- [x] Hecho

## T17. Login con contraseña
- **Qué:** `PaginaAcceso.tsx`: correo + contraseña como paso inicial; "Entra con un código" → flujo de código; al verificar el código → `/acceso/clave`.
- **Terminado cuando:** las pruebas cubren CA-15, el código que lleva a `/acceso/clave`, dominio inválido sin llamar a Supabase, EN y sin "Crear cuenta" ni Google.
- [x] Hecho

## T18. Pantalla Crear contraseña (`/acceso/clave`) y enlace en Perfil
- **Terminado cuando:** las pruebas cubren CA-16 a CA-18, sin sesión → `/acceso`, error de red y EN.
- [x] Hecho

## T19. Baja con ban (antes T11)
- **Qué:** `action: 'deactivate'` en `crear-estudiante` + "Dar de baja" con confirmación en Estudiantes.
- **Terminado cuando:** las pruebas cubren `validarBaja`, 404 a un admin, la secuencia perfil + ban, el 500 si falla una parte y la confirmación en la UI (CA-20). CA-8 se comprueba en la base alojada después de desplegar (T21).
- [x] Hecho

## T20. Semestre, teléfono y carrera en el alta (RN-40, [PROVISIONAL P-45])
- **Qué:** migración `*_acceso_profile_extra_fields.sql`, `validarAlta` y `guardarPerfil`, formulario, lista, `AuthProvider` y Perfil.
- **Terminado cuando:** las pruebas cubren CA-19 (vacíos permitidos, semestre fuera de rango, teléfono inválido) en la función y en la página.
- [x] Hecho

## T21. `despliegue.md` y cierre
- **Qué:** pasos para la migración, volver a desplegar `crear-estudiante`, Auth > Providers > Email (contraseña, mínimo 8) y el recorrido nuevo.
- **Terminado cuando:** `typecheck`, `lint`, `test`, `build` y `test:e2e` en verde con salida real; `revisor` sin fallos abiertos.
- [x] Hecho. El humo e2e se corrió en el puerto 5174 porque el 5173 estaba ocupado por otra app de la computadora.

# Actualización del 15 dic 2026: enlace al correo y correo de acceso al crear la cuenta (DE-22, DE-23)
> Rama `feat/acceso-contrasenas`, rebasada sobre `main` después del PR #9. Spec §4.1, §5, §10 y CA-1 a CA-4, CA-16, CA-17, CA-21 a CA-23.

## T22. Login con enlace al correo
- **Qué:** `PaginaAcceso` pide el enlace con `emailRedirectTo: <origen>/acceso/clave` y queda en "revisa tu correo" (reenviar a los 60 s, usar otro correo). `enlace.ts` (`urlDelEnlace`, `enlaceConError`). `PaginaClave` sin sesión y con el error del enlace en el hash → `/acceso?motivo=enlace`, que abre el pedido de otro. Se quitan el campo del código, `verifyOtp` y `codigo.ts`. Textos es/en.
- **Terminado cuando:** las pruebas cubren CA-1 a CA-4, CA-23, el mismo texto exista o no la cuenta y EN sin español.
- [x] Hecho

## T23. Correo de acceso al crear la cuenta y "Reenviar acceso"
- **Qué:** `crear-estudiante` manda el enlace después de guardar el perfil (`enviarEnlace`, `POST /auth/v1/otp`, secreto `SITE_URL`) y responde `email_sent`; acción `send_access` (404 a admin, baja o inexistente; 429 `too_many`). En Estudiantes, los dos avisos del alta y "Reenviar acceso" en las filas Activa y Bloqueada.
- **Terminado cuando:** las pruebas cubren CA-21 y CA-22 en la función, en la capa HTTP y en la página.
- [x] Hecho

## T24. Script de respaldo con enlace
- **Qué:** `scripts/codigo-acceso-demo.mjs` pasa a `scripts/enlace-acceso-demo.mjs <correo> [sitio]`, con `redirectTo` a `<sitio>/acceso/clave`, e imprime `action_link`.
- **Terminado cuando:** `node --check` pasa y `--help` se imprime sin leer el archivo de variables.
- [x] Hecho

## T25. Documentos
- **Qué:** PRD (RN-03, D-48, P-05, alcance, §5), `revision.md` (punto 34), esta spec, `despliegue.md` (Redirect URLs, `SITE_URL`, ensayo), backlog E1, `decisiones.md` (DE-22, DE-23, PR-01), `deuda-tecnica.md` (DT-A8, DT-A3), `AGENTS.md` y `README.md`.
- **Terminado cuando:** no queda "código" como forma de entrar en los documentos del carril (salvo el historial y DT-A8); `revisor` sin fallos abiertos.
- [x] Hecho

## T26. Rediseño de Estudiantes (CA-15)
- **Qué:** buscador y filtros, tabla en la compu y tarjetas en el celular, menú de acciones, confirmaciones en diálogo y alta en un panel lateral.
- **Terminado cuando:** pruebas de `PaginaEstudiantes.test.tsx` en verde, capturas a 360 y 1280 px.
- [x] Hecho. `PaginaEstudiantes` con buscador, filtros, tabla en la compu y tarjetas en el celular; `MenuAcciones` (⋮) y `Dialogo` (confirmaciones y panel de alta).
