begin;

-- Keep the source identity even if a booking is later removed. The expense and
-- its allocation must survive; the budget then treats it as an actual expense.
alter table public.travel_expenses
  add column budget_booking_kind text,
  add column budget_booking_id uuid,
  add constraint travel_expense_budget_booking_pair check (
    (budget_booking_kind is null) = (budget_booking_id is null)
    and (budget_booking_kind is null or budget_booking_kind in ('flight','accommodation','activity','car_rental'))
  );

create view public.trip_budget_bookings with (security_invoker = true) as
select trip_id, id, 'flight'::text as kind, 'flight'::text as category,
       nullif(concat_ws(' · ', flight_number, nullif(concat_ws(' → ', departure_airport_code, arrival_airport_code), '')), '') as label,
       (departure_at at time zone 'UTC')::date as booking_date, null::numeric as amount, null::text as currency
from public.trip_flights where flight_status <> 'cancelled'
union all
select trip_id, id, 'accommodation', 'accommodation', name,
       (check_in_at at time zone 'UTC')::date, null, null
from public.trip_accommodations where reservation_status <> 'cancelled'
union all
select trip_id, id, 'activity',
       case when activity_type in ('transport','transport_activity') then 'transport' else 'activity' end,
       title, (start_at at time zone 'UTC')::date, amount, currency
from public.trip_activities where reservation_status <> 'cancelled'
union all
select trip_id, id, 'car_rental', 'car_rental', nullif(concat_ws(' · ', provider, pickup_city), ''),
       (pickup_at at time zone 'UTC')::date, null, null
from public.trip_car_rentals where reservation_status <> 'cancelled';

revoke all on public.trip_budget_bookings from public, anon, authenticated, service_role;
grant select on public.trip_budget_bookings to authenticated;

create function public.check_expense_budget_booking()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if new.budget_booking_id is not null and
     (tg_op = 'INSERT' or (new.trip_id, new.budget_booking_kind, new.budget_booking_id)
          is distinct from (old.trip_id, old.budget_booking_kind, old.budget_booking_id)) then
    if new.payer_user_id is null or not public.is_trip_member(new.trip_id)
       or not exists (
        select 1 from public.trip_budget_bookings b
        where b.trip_id = new.trip_id and b.kind = new.budget_booking_kind and b.id = new.budget_booking_id
    ) then
      raise exception 'Booking unavailable for this expense' using errcode = '23503';
    end if;
  end if;
  return new;
end $$;

create trigger check_expense_budget_booking
before insert or update of trip_id, budget_booking_kind, budget_booking_id on public.travel_expenses
for each row execute function public.check_expense_budget_booking();

-- Retain the creator-only policy and optimistic revision of the EXP-01 edit.
create or replace function public.guard_shared_expense_split_edit_v2()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if old.payer_user_id is null
     or old.created_by is distinct from auth.uid()
     or (to_jsonb(new) - array['split_shares','split_revision','budget_booking_kind','budget_booking_id'])
        is distinct from (to_jsonb(old) - array['split_shares','split_revision','budget_booking_kind','budget_booking_id']) then
    raise exception 'Only the original creator can revise allocation or booking'
      using errcode = '42501';
  end if;
  new.split_revision := old.split_revision + 1;
  return new;
end $$;

create function public.get_trip_budget_v2(p_trip_id uuid)
returns jsonb language plpgsql stable security invoker set search_path = '' as $$
begin
  if auth.uid() is null or not public.is_trip_member(p_trip_id) then
    raise exception 'Trip unavailable' using errcode = '42501';
  end if;

  return (
    with bookings as (
      select * from public.trip_budget_bookings where trip_id = p_trip_id
    ), component_links as (
      select component_id,
        case when flight_id is not null then 'flight' when accommodation_id is not null then 'accommodation' else 'activity' end as kind,
        coalesce(flight_id, accommodation_id, activity_id) as source_id
      from public.trip_proposal_component_links where trip_id = p_trip_id
      union
      select component_id, source_kind, source_id
      from public.trip_standalone_component_links where trip_id = p_trip_id
    ), prices as (
      select distinct on (c.source_kind, c.source_id)
        c.source_kind, c.source_id, c.currency, c.expected_amount, c.confirmed_amount, c.unknown_required_costs
      from public.trip_component_costs c
      join component_links l on l.component_id = c.component_id and l.kind = c.source_kind and l.source_id = c.source_id
      where c.trip_id = p_trip_id
      order by c.source_kind, c.source_id, (c.confirmed_amount is not null) desc,
        (c.expected_amount is not null) desc, c.updated_at desc, c.component_id
    ), priced_bookings as (
      select b.id, b.kind, b.category, case when coalesce(p.confirmed_amount,p.expected_amount) is not null then p.currency else b.currency end as currency,
        coalesce(p.confirmed_amount, p.expected_amount, b.amount) as projected,
        p.confirmed_amount as confirmed, coalesce(jsonb_array_length(p.unknown_required_costs),0) as unknown_extras
      from bookings b left join prices p on p.source_kind = b.kind and p.source_id = b.id
    ), expenses as (
      select b.id as booking_id, b.kind as booking_kind, b.currency as booking_currency,
        e.amount, e.currency,
        coalesce(b.category, case lower(e.category)
          when 'menjar' then 'food' when 'vols' then 'flight' when 'transport' then 'transport'
          when 'entrades' then 'activity' when 'allotjament' then 'accommodation' when 'hotel' then 'accommodation'
          when 'lloguer de cotxes' then 'car_rental' when 'compres' then 'shopping' else 'other' end) as category
      from public.travel_expenses e
      left join priced_bookings b on b.id = e.budget_booking_id and b.kind = e.budget_booking_kind
      where e.trip_id = p_trip_id and e.amount is not null and e.currency ~ '^[A-Z]{3}$'
    ), linked_payments as (
      select booking_id, booking_kind, sum(amount) as paid
      from expenses where booking_currency = currency group by booking_id, booking_kind
    ), costs as (
      select b.category, b.currency, greatest(b.projected, p.paid) as projected,
        b.confirmed, p.paid
      from priced_bookings b
      left join linked_payments p on p.booking_id = b.id and p.booking_kind = b.kind
      where b.currency is not null and (b.projected is not null or p.paid is not null)
      union all
      select category, currency, case when booking_currency is null then amount end,
        case when booking_id is null then amount end, amount
      from expenses where booking_currency is distinct from currency
    ), totals as (
      select currency, category, sum(projected) as projected, sum(confirmed) as confirmed, sum(paid) as paid
      from costs group by grouping sets ((currency), (category, currency))
    )
    select jsonb_build_object(
      'settings', (select jsonb_build_object('target_amount', target_amount,'maximum_amount', maximum_amount,
          'currency', currency,'revision', revision) from public.trip_budget_settings where trip_id = p_trip_id),
      'currencies', coalesce((select jsonb_agg(to_jsonb(t) - 'category' order by currency)
        from totals t where category is null), '[]'::jsonb),
      'categories', coalesce((select jsonb_agg(to_jsonb(t) order by category, currency)
        from totals t where category is not null), '[]'::jsonb),
      'unknown_categories', coalesce((select jsonb_object_agg(category, missing) from (
        select category, count(*) filter (where projected is null) + sum(unknown_extras) as missing
        from priced_bookings group by category
      ) m where missing > 0), '{}'::jsonb),
      'mixed_payment_currency', exists (select 1 from expenses where booking_currency <> currency)
    )
  );
end $$;

revoke all on function public.get_trip_budget_v2(uuid) from public, anon, authenticated, service_role;
grant execute on function public.get_trip_budget_v2(uuid) to authenticated;

commit;
