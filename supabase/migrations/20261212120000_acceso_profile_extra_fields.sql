-- Carril A (docs/specs/01-acceso-y-cuentas/spec.md §5 y §8, actualización del 12 dic 2026).
-- RN-40, D-42: al dar de alta a un estudiante se registran semestre, teléfono y carrera.
-- [PROVISIONAL P-45] Todos opcionales mientras el cliente no diga cuáles son obligatorios.
--
-- Depende de public.profiles (contrato de A, borradores/01_acceso_contrato.sql), que todavía no tiene
-- migración en el repo: ver DT-A1 en docs/deuda-tecnica.md.
--
-- Seguridad: NO se agrega grant de update. Solo los escribe la Edge Function crear-estudiante con la
-- service_role. La lectura ya la cubren el grant de select y la RLS de profiles (cada quien lee lo suyo;
-- el admin, todo).

alter table public.profiles
  add column if not exists semester smallint
    constraint profiles_semester_range check (semester between 1 and 12),
  add column if not exists phone text
    constraint profiles_phone_format check (
      phone ~ '^\+?[0-9 ]+$' and char_length(regexp_replace(phone, '[^0-9]', '', 'g')) between 7 and 15
    ),
  add column if not exists career text
    constraint profiles_career_length check (btrim(career) <> '' and char_length(career) <= 80);

comment on column public.profiles.semester is 'RN-40. Semestre que cursa (1 a 12). Opcional [PROVISIONAL P-45].';
comment on column public.profiles.phone is 'RN-40. Teléfono de contacto: de 7 a 15 dígitos, con espacios y un + inicial opcionales. Opcional [PROVISIONAL P-45].';
comment on column public.profiles.career is 'RN-40. Carrera, hasta 80 caracteres. Opcional [PROVISIONAL P-45].';
