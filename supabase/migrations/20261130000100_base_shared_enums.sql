-- Enums compartidos por los tres carriles (docs/arquitectura.md, "Tipos compartidos").
-- Convención: todo el esquema en inglés, como las tablas existentes del catálogo (docs/decisiones.md, DE-14).
-- Espejo en TypeScript: app/src/lib/estados.ts. Si cambia uno, cambia el otro en el mismo PR.
-- Lo compartido solo se cambia por PR pequeño y avisado (AGENTS.md, regla anti-choque 1).
-- Pendiente de aplicar por la dueña del proyecto alojado.

do $$
begin
  -- RN-35: los 8 estados de una reserva. "Conflicto" NO va aquí: es una marca (RN-36).
  if not exists (select 1 from pg_type where typname = 'reservation_status' and typnamespace = 'public'::regnamespace) then
    create type public.reservation_status as enum (
      'pending',        -- En espera
      'approved',       -- Aprobada
      'declined',       -- Rechazada
      'cancelled',      -- Cancelada
      'not_picked_up',  -- No retirada
      'in_progress',    -- En curso
      'overdue',        -- Atrasada
      'completed'       -- Finalizada
    );
  end if;

  -- RN-25 (Disponible, Ocupado, Mantenimiento) + RN-38 (Dañado, Extraviado: salen del catálogo).
  -- [PROVISIONAL PR-14] damaged/lost incluidos aquí; el carril B lo confirma en su spec.
  -- Ojo: assets.status hoy es text con default 'disponible' (en español). El carril B lo migra
  -- a este enum en una migración NUEVA, mapeando 'disponible' → 'available', etc.
  if not exists (select 1 from pg_type where typname = 'unit_status' and typnamespace = 'public'::regnamespace) then
    create type public.unit_status as enum (
      'available',    -- Disponible
      'occupied',     -- Ocupado
      'maintenance',  -- Mantenimiento
      'damaged',      -- Dañado
      'lost'          -- Extraviado
    );
  end if;

  -- D-01: dos roles. [PROVISIONAL P-03] La bodega COCOA usa una cuenta de administrador.
  if not exists (select 1 from pg_type where typname = 'user_role' and typnamespace = 'public'::regnamespace) then
    create type public.user_role as enum ('student', 'admin');
  end if;

  -- RN-37: estado de la cuenta de un estudiante.
  if not exists (select 1 from pg_type where typname = 'account_status' and typnamespace = 'public'::regnamespace) then
    create type public.account_status as enum (
      'active',       -- Activa
      'blocked',      -- Bloqueada (hasta una fecha, RN-22/23)
      'deactivated'   -- Dada de baja (RN-04)
    );
  end if;
end
$$;

comment on type public.reservation_status is 'RN-35. Transiciones válidas en change_request_status (carril C) y app/src/lib/estados.ts.';
comment on type public.unit_status        is 'RN-25 y RN-38. Solo available es reservable.';
comment on type public.user_role          is 'D-01. Sin tercer rol (P-03).';
comment on type public.account_status     is 'RN-37.';
