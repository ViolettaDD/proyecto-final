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

## T7. Script de código de respaldo para la demo  [demo-miércoles]
- **Qué:** `scripts/codigo-acceso-demo.mjs <correo>`: `auth.admin.generateLink({ type: 'magiclink' })` con la service_role de `scripts/.env.local` e imprime `email_otp`. No crea usuarios (si no existe, falla).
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
- [ ] Hecho

## T11. Baja con ban  [después]
- **Qué:** `action: 'deactivate'` en `crear-estudiante` + botón "Dar de baja" con confirmación.
- **Terminado cuando:** el baneado no recibe código y, si tenía sesión, la pierde al recargar (CA-8).
- [ ] Hecho

## T12. Correos: `enviar-correo` + webhook  [después]
- **Qué:** la función con plantillas es, filtro RN-32 y `WEBHOOK_SECRET`; instrucciones del webhook sobre `reservations`.
- **Depende de:** la tabla `reservations` de C y un dominio verificado en Resend.
- [ ] Hecho

## T13. pg_cron: recordatorios y fin de bloqueos; `account_blocks`; `settings`  [después]
- [ ] Hecho
