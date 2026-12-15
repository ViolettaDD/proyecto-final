-- RN-39, [PROVISIONAL P-46]. Conserva la firma de los clientes anteriores y acepta omitir el motivo.
create or replace function public.cancel_reservation(p_reservation_id bigint, p_reason text)
returns public.reservations
language plpgsql security definer set search_path = ''
as $$
declare
  v public.reservations;
  v_reason text := nullif(btrim(p_reason), '');
begin
  if length(v_reason) > 280 then raise exception using message = 'reservas.note_too_long'; end if;
  select * into v from public.change_request_status(p_reservation_id, 'cancelled');
  if v_reason is not null then
    update public.reservations r set cancel_reason = v_reason where r.id = v.id returning * into v;
  end if;
  return v;
end $$;

create or replace function public.cancel_reservation(p_reservation_id bigint)
returns public.reservations
language sql security invoker set search_path = ''
as $$
  select public.cancel_reservation(p_reservation_id, null::text);
$$;

revoke execute on function public.cancel_reservation(bigint), public.cancel_reservation(bigint, text) from public, anon;
grant execute on function public.cancel_reservation(bigint), public.cancel_reservation(bigint, text) to authenticated;
