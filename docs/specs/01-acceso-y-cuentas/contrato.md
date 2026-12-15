# Contrato del carril A (acceso, cuentas y correos) para B y C

> Estado: **Borrador**. SQL **sin aplicar**: [borradores/01_acceso_contrato.sql](borradores/01_acceso_contrato.sql).
> Convención (DE-14): todo en inglés y valores de los enums compartidos (`user_role`, `account_status`).
> **Cambio respecto a [docs/arquitectura.md](../../arquitectura.md):** `can_request(p_profile_id)` se reemplaza por **`is_blocked(p_user_id)`**, con la lógica invertida.

## 1. Tablas

| Tabla | Columnas | Quién lee | Quién escribe |
|---|---|---|---|
| `profiles` | `id uuid pk = auth.users.id`, `email text unique` (minúsculas), `full_name text`, `student_code text?` [CB], `semester smallint?` (1 a 12), `phone text?`, `career text?` (RN-40, [PROVISIONAL P-45]), `role user_role`, `account_status account_status`, `blocked_until timestamptz?`, `block_reason ('late_return'\|'damage')?`, `created_at`, `updated_at` | Estudiante: **solo su fila**. Admin: todas | Admin, directo solo en `full_name` y `student_code`. El estado de cuenta cambia **solo** con `block_student` y `unblock_student` (y la baja con ban, en la Edge Function). `role`, `email`, `semester`, `phone` y `career`: solo la service_role (`crear-estudiante`) |
| `authorized_emails` | `email text pk`, `role user_role`, `created_by uuid?`, `created_at` | Solo admin | Solo la Edge Function `crear-estudiante` |

- **`role` es un espejo.** La verdad es `auth.users.app_metadata.role`, que solo escribe la service_role (en la Edge Function o en `scripts/crear-usuarios-demo.mjs`).
- **`account_status`** = `active` (Activa), `blocked` (Bloqueada, siempre con `blocked_until`) o `deactivated` (Dada de baja, RN-04).
- **Un bloqueo vencido ya no cuenta**, aunque `account_status` siga en `blocked` porque el cron de fin de bloqueos todavía no corrió. Para mostrar el estado se usa el **estado efectivo**: `supabase.from('profiles').select('*, effective_status')`.
- **No hay `delete`.** La baja es un estado, así que las reservas de C nunca quedan huérfanas.

Para B y C: se leen `profiles(id, email, full_name, effective_status)` para mostrar quién pidió (el admin ve todas). **No** hagan join a `auth.users`.

## 2. Funciones

| Función | Retorno | Para qué | Quién la usa |
|---|---|---|---|
| `is_admin()` | `boolean` | `true` si el JWT trae `app_metadata.role = 'admin'`. No consulta tablas | **Todas** las políticas RLS de A, B y C: `using ((select public.is_admin()))` |
| `is_blocked(p_user_id uuid)` | `boolean` | `true` = **no** puede crear solicitudes: bloqueo vigente, dada de baja o sin perfil (falla cerrado). Solo se puede preguntar por uno mismo, salvo el admin (si no, da `acceso.not_allowed`) | C en `create_request`: `if public.is_blocked(auth.uid()) then raise …` (RN-22, P-24) |
| `effective_status(profiles)` | `account_status` | Estado que se muestra; un bloqueo vencido cuenta como `active` | UI de A, B y C (columna calculada) |
| `block_student(p_user_id uuid, p_reason text, p_reservation_id bigint default null)` | `profiles` | Bloquea 14 días desde ahora (o mantiene la fecha más lejana). `p_reason`: `'late_return'` o `'damage'`. Solo admin y solo sobre cuentas de estudiante | C al registrar una devolución atrasada (RN-22); B o admin al registrar un daño (RN-23) |
| `unblock_student(p_user_id uuid)` | `profiles` | Quitar el bloqueo antes de tiempo (P-38). Solo admin | Pantalla Estudiantes (A) |

Errores: `raise exception` con `message = 'acceso.<codigo>'`. Los códigos son `not_allowed`, `not_found` e `invalid_reason`; se traducen con `acceso:errores.<codigo>`.

### Por qué `is_admin()` lee el JWT y no `profiles`
1. **Sin recursión de RLS:** la política de `profiles` no puede consultar `profiles`. Además es barata en cada política de B y C.
2. **Nadie se asciende solo:** `app_metadata` solo lo escribe la service_role. Un estudiante no la puede cambiar ni con supabase-js, y `profiles.role` no se puede editar desde el cliente (ni por el admin).
3. **Costo aceptado:** un cambio de rol se nota cuando se renueva el token, en 1 h como máximo. La baja y el bloqueo **no** esperan: `is_blocked()` lee `profiles` al momento, y la baja además banea la cuenta en Auth (spec).

## 3. Seguridad (RLS)

| Tabla | select | insert | update | delete |
|---|---|---|---|---|
| `profiles` | propia o `is_admin()` | — (service_role) | `is_admin()`, solo `full_name` y `student_code` | — |
| `authorized_emails` | `is_admin()` | — (service_role) | — | — |

`anon` no ve nada. La service_role vive **solo** en los secretos de las Edge Functions y en `scripts/.env.local`; nunca en `app/` ni en el repo.

## 4. Lo que A espera de C (eventos para los correos, RN-27 a RN-30) [PROVISIONAL]
- Que la tabla `reservations` tenga `status` y `profile_id`. A configura un **webhook de base de datos** (Supabase > Database > Webhooks) sobre `insert` y `update` de `reservations` que llama a la Edge Function `enviar-correo`. C **no** llama funciones de A para avisar. El detalle va en la spec de A.

## 5. Tipos TypeScript (`app/src/features/acceso/tipos.ts`)

```ts
import type { EstadoCuenta, Rol } from '../../lib/estados'

export interface Perfil {
  id: string
  email: string
  full_name: string
  student_code: string | null
  semester: number | null
  phone: string | null
  career: string | null
  role: Rol
  account_status: EstadoCuenta
  effective_status: EstadoCuenta // columna calculada
  blocked_until: string | null // ISO; mostrar con lib/fechas.ts: "Bloqueada hasta el mié 9 dic"
  block_reason: 'late_return' | 'damage' | null
  created_at: string
}
export type CodigoErrorAcceso = 'not_allowed' | 'not_found' | 'invalid_reason'
```

## 6. Cómo se aplica (sin CLI)
La **dueña del proyecto** avisa en el grupo y pega en Supabase > SQL Editor, en este orden:
1. `supabase/migrations/20261130000100_base_shared_enums.sql`, si aún no está.
2. [borradores/01_acceso_contrato.sql](borradores/01_acceso_contrato.sql).
3. [borradores/02_backfill_usuarios_existentes.sql](borradores/02_backfill_usuarios_existentes.sql), si ya existen usuarios demo. Al final muestra una tabla para verificar que el rol del espejo coincide con el del JWT.

Los dos archivos de A son re-ejecutables: usan `if not exists`, `create or replace`, `drop policy if exists` y `on conflict do nothing`. Después, B y C ya pueden usar `is_admin()` en sus políticas.
