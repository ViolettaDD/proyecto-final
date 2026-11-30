-- Enums compartidos por los tres carriles (docs/arquitectura.md, "Tipos compartidos").
-- Espejo en TypeScript: app/src/lib/estados.ts. Si cambia uno, cambia el otro en el mismo PR.
-- Lo compartido solo se cambia por PR pequeño y avisado (AGENTS.md, regla anti-choque 1).
-- Pendiente de aplicar por la dueña del proyecto alojado.

do $$
begin
  -- RN-35: los 8 estados de una reserva. "Conflicto" NO va aquí: es una marca (RN-36).
  if not exists (select 1 from pg_type where typname = 'estado_reserva' and typnamespace = 'public'::regnamespace) then
    create type public.estado_reserva as enum (
      'en_espera',    -- En espera
      'aprobada',     -- Aprobada
      'rechazada',    -- Rechazada
      'cancelada',    -- Cancelada
      'no_retirada',  -- No retirada
      'en_curso',     -- En curso
      'atrasada',     -- Atrasada
      'finalizada'    -- Finalizada
    );
  end if;

  -- RN-25 (Disponible, Ocupado, Mantenimiento) + RN-38 (Dañado, Extraviado: salen del catálogo).
  -- [PROVISIONAL PR-14] Dañado/Extraviado incluidos aquí; el carril B lo confirma en su spec.
  if not exists (select 1 from pg_type where typname = 'estado_unidad' and typnamespace = 'public'::regnamespace) then
    create type public.estado_unidad as enum (
      'disponible', 'ocupado', 'mantenimiento', 'danado', 'extraviado'
    );
  end if;

  -- D-01: dos roles. [PROVISIONAL P-03] La bodega COCOA usa una cuenta de administrador.
  if not exists (select 1 from pg_type where typname = 'rol_usuario' and typnamespace = 'public'::regnamespace) then
    create type public.rol_usuario as enum ('estudiante', 'administrador');
  end if;

  -- RN-37: estado de la cuenta de un estudiante.
  if not exists (select 1 from pg_type where typname = 'estado_cuenta' and typnamespace = 'public'::regnamespace) then
    create type public.estado_cuenta as enum ('activa', 'bloqueada', 'dada_de_baja');
  end if;
end
$$;

comment on type public.estado_reserva is 'RN-35. Transiciones válidas en cambiar_estado_solicitud (carril C) y app/src/lib/estados.ts.';
comment on type public.estado_unidad  is 'RN-25 y RN-38. Solo disponible es reservable.';
comment on type public.rol_usuario    is 'D-01. Sin tercer rol (P-03).';
comment on type public.estado_cuenta  is 'RN-37.';
